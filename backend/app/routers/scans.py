import uuid
from datetime import date
from typing import Annotated
from app.core.errors import ApiError
from app.schemas.report import ReportOut
from app.services import audit_service, patient_service, report_service, scan_service, storage_service
from fastapi import APIRouter, File, Form, Request, UploadFile
from fastapi.responses import FileResponse

from app.core.errors import ApiError, not_implemented
from app.core.permissions import AdminUser, AnyUser, DbSession, RadiologistUser
from app.models import Scan
from app.models.enums import AuditAction, MriSequence, ScanPlane
from app.schemas.common import MessageResponse
from app.schemas.review import ReviewCreate
from app.schemas.scan import ScanDetail
from app.services import audit_service, patient_service, scan_service, storage_service

router = APIRouter(prefix="/scans", tags=["scans"])


def _scan_or_404(db: DbSession, scan_id: uuid.UUID) -> Scan:
    scan = db.get(Scan, scan_id)
    if scan is None:
        raise ApiError(404, "scan_not_found", "Scan not found.")
    return scan


@router.post("", response_model=ScanDetail, status_code=201)
def upload_scan(
    user: AnyUser,
    db: DbSession,
    request: Request,
    patient_id: Annotated[uuid.UUID, Form()],
    scan_date: Annotated[date, Form()],
    file: Annotated[UploadFile, File()],
    mri_sequence: Annotated[MriSequence, Form()] = MriSequence.UNKNOWN,
    plane: Annotated[ScanPlane, Form()] = ScanPlane.UNKNOWN,
    acknowledge_warnings: Annotated[bool, Form()] = False,
) -> ScanDetail:
    """Validate, store under a random name, analyze, save the AI result."""
    # TODO: duplicate-file warning (same hash) that acknowledge_warnings can confirm.
    patient = patient_service.get_active(db, patient_id)
    if patient is None:
        raise ApiError(404, "patient_not_found", "Patient not found.")
    scan = scan_service.create_scan(db, patient, user, file, scan_date, mri_sequence, plane)
    audit_service.record(db, AuditAction.SCAN_UPLOAD, request, user.id, "scan", str(scan.id))
    db.commit()
    return scan_service.detail_out(db, scan)


@router.get("/{scan_id}", response_model=ScanDetail)
def get_scan(user: AnyUser, db: DbSession, request: Request, scan_id: uuid.UUID) -> ScanDetail:
    scan = _scan_or_404(db, scan_id)
    audit_service.record(db, AuditAction.RESULT_VIEW, request, user.id, "scan", str(scan.id))
    db.commit()
    return scan_service.detail_out(db, scan)


@router.get("/{scan_id}/image", response_class=FileResponse)
def get_scan_image(_: AnyUser, db: DbSession, scan_id: uuid.UUID) -> FileResponse:
    """Login required. The path never leaves the server."""
    scan = _scan_or_404(db, scan_id)
    return FileResponse(storage_service.resolve(scan.file_path))


@router.get("/{scan_id}/overlay", response_class=FileResponse)
def get_scan_overlay(_: AnyUser, db: DbSession, scan_id: uuid.UUID) -> FileResponse:
    _scan_or_404(db, scan_id)
    prediction = scan_service.latest_prediction(db, scan_id)
    if prediction is None or not prediction.overlay_path:
        raise ApiError(404, "file_not_found", "No heatmap for this scan.")
    return FileResponse(storage_service.resolve(prediction.overlay_path))


@router.get("/{scan_id}/mask", response_class=FileResponse)
def get_scan_mask(_: AnyUser, db: DbSession, scan_id: uuid.UUID) -> FileResponse:
    _scan_or_404(db, scan_id)
    prediction = scan_service.latest_prediction(db, scan_id)
    if prediction is None or not prediction.mask_path:
        raise ApiError(404, "file_not_found", "No mask for this scan.")
    return FileResponse(storage_service.resolve(prediction.mask_path))


@router.post("/{scan_id}/reanalyze", response_model=ScanDetail)
def reanalyze_scan(
    user: AdminUser, db: DbSession, request: Request, scan_id: uuid.UUID
) -> ScanDetail:
    """Adds a new prediction. Older ones are kept with is_latest = false."""
    scan = _scan_or_404(db, scan_id)
    scan_service.reanalyze(db, scan)
    audit_service.record(db, AuditAction.SCAN_REANALYZE, request, user.id, "scan", str(scan.id))
    db.commit()
    return scan_service.detail_out(db, scan)


@router.post("/{scan_id}/review", response_model=ScanDetail, status_code=201)
def save_review(
    user: RadiologistUser, db: DbSession, request: Request, scan_id: uuid.UUID, body: ReviewCreate
) -> ScanDetail:
    """Only a Radiologist may save. The AI result is not changed."""
    scan = _scan_or_404(db, scan_id)
    if scan_service.latest_prediction(db, scan.id) is None:
        raise ApiError(400, "no_ai_result", "This scan has no AI result to review.")
    scan_service.add_review(
        db, scan, user, body.decision, body.final_impression, body.disagree_reason
    )
    audit_service.record(db, AuditAction.REVIEW_SAVE, request, user.id, "scan", str(scan.id))
    db.commit()
    return scan_service.detail_out(db, scan)


@router.post("/{scan_id}/report", response_model=ReportOut, status_code=201)
def generate_report(
    user: AnyUser, db: DbSession, request: Request, scan_id: uuid.UUID
) -> ReportOut:
    """A new report version. Technicians only get reviewed scans."""
    scan = _scan_or_404(db, scan_id)
    report = report_service.create_report(db, scan, user)
    audit_service.record(
        db, AuditAction.REPORT_GENERATE, request, user.id, "report", str(report.id)
    )
    db.commit()
    return report_service.report_out(db, report)