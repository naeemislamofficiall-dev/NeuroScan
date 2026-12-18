"""Upload validation, analysis, and building scan responses."""

import hashlib
import io
import logging
import uuid
from datetime import date

from fastapi import UploadFile
from PIL import Image, UnidentifiedImageError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import MIN_IMAGE_SIDE_PX, get_settings
from app.core.errors import ApiError
from app.models import Patient, Prediction, Review, Scan, User
from app.models.enums import Detection, MriSequence, ReviewDecision, ScanPlane, ScanStatus
from app.schemas.scan import PredictionOut, ReviewOut, ScanDetail, ScanSummary
from app.services import inference_service, storage_service

logger = logging.getLogger(__name__)

ALLOWED_FORMATS = {"JPEG": "jpg", "PNG": "png"}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}
ANALYSIS_FAILED_MESSAGE = "Analysis failed. Please try again."
MAX_IMAGE_PIXELS = 40_000_000
HIGH_PRIORITY_SCORE = 0.80


def is_high_priority(prediction: Prediction | None) -> bool:
    return bool(
        prediction
        and prediction.detection == Detection.TUMOR_SUSPECTED
        and prediction.score >= HIGH_PRIORITY_SCORE
    )


def read_and_validate(file: UploadFile) -> tuple[bytes, str]:
    """Check extension, size and real content. Returns (bytes, stored extension)."""
    settings = get_settings()
    name = (file.filename or "").lower()
    if not any(name.endswith(ext) for ext in ALLOWED_EXTENSIONS):
        raise ApiError(422, "invalid_file_type", "Only JPG and PNG files are allowed.")
    data = file.file.read(settings.max_upload_bytes + 1)
    if len(data) > settings.max_upload_bytes:
        raise ApiError(413, "file_too_large", f"File is larger than {settings.max_upload_mb} MB.")
    try:
        with Image.open(io.BytesIO(data)) as image:
            width, height = image.size
            image_format = image.format or ""
            if width * height > MAX_IMAGE_PIXELS:
                raise ApiError(422, "image_too_large", "Image resolution is too large.")
            image.verify()
    except Image.DecompressionBombError as exc:
        raise ApiError(422, "image_too_large", "Image resolution is too large.") from exc
    except (UnidentifiedImageError, OSError, SyntaxError) as exc:
        raise ApiError(422, "invalid_image", "This file is not a readable image.") from exc
    if image_format not in ALLOWED_FORMATS:
        raise ApiError(422, "invalid_file_type", "Only JPG and PNG files are allowed.")
    if min(width, height) < MIN_IMAGE_SIDE_PX:
        raise ApiError(422, "image_too_small", f"Image must be at least {MIN_IMAGE_SIDE_PX} px.")
    return data, ALLOWED_FORMATS[image_format]


def _run_analysis(db: Session, scan: Scan, data: bytes) -> None:
    """Run the predictor and store the result. A failure marks the scan failed."""
    try:
        result = inference_service.predictor().predict(data)
    except Exception:
        logger.exception("analysis failed for scan %s", scan.id)
        scan.status = ScanStatus.FAILED
        scan.error_message = ANALYSIS_FAILED_MESSAGE
        db.commit()
        return
    db.execute(
        Prediction.__table__.update().where(Prediction.scan_id == scan.id).values(is_latest=False)
    )
    db.add(
        Prediction(
            scan_id=scan.id,
            model_version=result.model_version,
            detection=result.detection,
            predicted_class=result.predicted_class,
            score=result.scores[result.predicted_class],
            probabilities=result.scores,
            overlay_path=result.heatmap_path,
            inference_ms=result.inference_ms,
            is_latest=True,
            is_low_confidence=result.is_low_confidence,
        )
    )
    scan.status = ScanStatus.PENDING_REVIEW
    scan.error_message = None
    db.commit()


def create_scan(
    db: Session,
    patient: Patient,
    user: User,
    file: UploadFile,
    scan_date: date,
    mri_sequence: MriSequence,
    plane: ScanPlane,
) -> Scan:
    data, extension = read_and_validate(file)
    scan = Scan(
        patient_id=patient.id,
        uploaded_by=user.id,
        file_path=storage_service.save_bytes("uploads", data, extension),
        file_hash=hashlib.sha256(data).hexdigest(),
        file_type=extension,
        scan_date=scan_date,
        mri_sequence=mri_sequence,
        plane=plane,
        status=ScanStatus.PROCESSING,
    )
    db.add(scan)
    db.commit()
    _run_analysis(db, scan, data)
    return scan


def reanalyze(db: Session, scan: Scan) -> None:
    scan.status = ScanStatus.PROCESSING
    db.commit()
    data = storage_service.resolve(scan.file_path).read_bytes()
    _run_analysis(db, scan, data)


def latest_prediction(db: Session, scan_id: uuid.UUID) -> Prediction | None:
    return db.scalar(
        select(Prediction)
        .where(Prediction.scan_id == scan_id, Prediction.is_latest.is_(True))
        .order_by(Prediction.created_at.desc())
        .limit(1)
    )


def latest_review(db: Session, scan_id: uuid.UUID) -> Review | None:
    return db.scalar(
        select(Review).where(Review.scan_id == scan_id).order_by(Review.created_at.desc()).limit(1)
    )


def prediction_out(prediction: Prediction) -> PredictionOut:
    return PredictionOut(
        id=prediction.id,
        model_version=prediction.model_version,
        detection=prediction.detection,
        predicted_class=prediction.predicted_class,
        score=prediction.score,
        class_scores=prediction.probabilities,
        is_low_confidence=prediction.is_low_confidence,
        has_overlay=bool(prediction.overlay_path),
        has_mask=bool(prediction.mask_path),
        inference_ms=prediction.inference_ms,
        is_latest=prediction.is_latest,
        created_at=prediction.created_at,
    )


def summary_out(db: Session, scan: Scan, patient: Patient) -> ScanSummary:
    prediction = latest_prediction(db, scan.id)
    return ScanSummary(
        id=scan.id,
        patient_id=patient.id,
        patient_code=patient.patient_code,
        patient_name=patient.full_name,
        scan_date=scan.scan_date,
        mri_sequence=scan.mri_sequence,
        plane=scan.plane,
        status=scan.status,
        detection=prediction.detection if prediction else None,
        predicted_class=prediction.predicted_class if prediction else None,
        score=prediction.score if prediction else None,
        created_at=scan.created_at,
        is_low_confidence=bool(prediction and prediction.is_low_confidence),
        patient_age=patient.age,
        patient_gender=patient.gender.value,
        is_high_priority=is_high_priority(prediction),
    )


def detail_out(db: Session, scan: Scan) -> ScanDetail:
    patient = db.get(Patient, scan.patient_id)
    latest = latest_prediction(db, scan.id)
    older = db.scalars(
        select(Prediction)
        .where(Prediction.scan_id == scan.id, Prediction.is_latest.is_(False))
        .order_by(Prediction.created_at.desc())
    ).all()
    review = latest_review(db, scan.id)
    doctor = db.get(User, review.doctor_id) if review else None
    base = summary_out(db, scan, patient)
    return ScanDetail(
        **base.model_dump(),
        error_message=scan.error_message,
        latest_prediction=prediction_out(latest) if latest else None,
        previous_predictions=[prediction_out(p) for p in older],
        review=(
            ReviewOut(
                id=review.id,
                doctor_id=review.doctor_id,
                doctor_name=doctor.full_name if doctor else "Unknown",
                decision=review.decision,
                final_impression=review.final_impression,
                disagree_reason=review.disagree_reason,
                created_at=review.created_at,
            )
            if review
            else None
        ),
        low_confidence_banner=bool(latest and latest.is_low_confidence),
    )


def add_review(
    db: Session,
    scan: Scan,
    doctor: User,
    decision: ReviewDecision,
    final_impression: str,
    disagree_reason: str | None,
) -> None:
    """A review is a new row. The AI prediction is never touched."""
    db.add(
        Review(
            scan_id=scan.id,
            doctor_id=doctor.id,
            decision=decision,
            final_impression=final_impression.strip(),
            disagree_reason=(disagree_reason or "").strip() or None,
        )
    )
    scan.status = ScanStatus.REVIEWED
    db.commit()
