"""PDF report generation (ReportLab) and report records."""

import io
import logging
import uuid
from dataclasses import dataclass
from datetime import date, datetime, time

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfgen import canvas
from sqlalchemy import Date, cast, func, select
from sqlalchemy.orm import Session

from app.core.errors import ApiError
from app.models import Patient, Report, Scan, User
from app.models.enums import Detection, PredictedClass, Role
from app.schemas.report import ReportListQuery, ReportOut
from app.services import scan_service, storage_service

logger = logging.getLogger(__name__)

NOT_REVIEWED_WATERMARK = "NOT REVIEWED BY DOCTOR"
DISCLAIMER = (
    "This report supports clinical decision making. It does not replace the judgement "
    "of a qualified doctor."
)
LOW_CONFIDENCE_WARNING = "Low confidence: the model score is low. Please review this scan carefully."
AI_FAILED_TEXT = "AI analysis failed for this scan. No AI result is available."
NO_REVIEW_TEXT = "No doctor review has been saved for this scan."
CLASS_LABELS = {
    PredictedClass.GLIOMA: "Glioma",
    PredictedClass.MENINGIOMA: "Meningioma",
    PredictedClass.PITUITARY: "Pituitary tumor",
    PredictedClass.NO_TUMOR: "No tumor",
}

PAGE_W, PAGE_H = A4
MARGIN = 18 * mm
CONTENT_W = PAGE_W - 2 * MARGIN
TITLE_SIZE = 16
HEADING_SIZE = 12
BODY_SIZE = 10
SMALL_SIZE = 8
LINE_GAP = 4
SECTION_GAP = 8
IMAGE_MAX_W = 80 * mm
IMAGE_MAX_H = 70 * mm
FOOTER_Y = 12 * mm
DISCLAIMER_Y = 24 * mm
MAX_TEXT_CHARS = 600
WATERMARK_SIZE = 44
WATERMARK_ANGLE = 35
WATERMARK_ALPHA = 0.25
WATERMARK_RGB = (0.85, 0.1, 0.1)


@dataclass
class ReportData:
    patient_code: str
    patient_name: str
    patient_age: int
    patient_gender: str
    scan_date: date
    mri_sequence: str
    plane: str
    image_bytes: bytes | None
    generated_at: datetime
    is_reviewed: bool
    model_version: str | None = None
    detection: str | None = None
    predicted_class: str | None = None
    score: float | None = None
    is_low_confidence: bool = False
    analysis_error: str | None = None
    doctor_name: str | None = None
    decision: str | None = None
    final_impression: str | None = None
    disagree_reason: str | None = None


class _Writer:
    """Writes lines top to bottom and keeps track of the vertical position."""

    def __init__(self, pdf: canvas.Canvas) -> None:
        self.pdf = pdf
        self.y = PAGE_H - MARGIN

    def line(self, text: str, size: int = BODY_SIZE, bold: bool = False) -> None:
        font = "Helvetica-Bold" if bold else "Helvetica"
        self.pdf.setFont(font, size)
        for part in simpleSplit(text, font, size, CONTENT_W):
            self.pdf.drawString(MARGIN, self.y, part)
            self.y -= size + LINE_GAP

    def heading(self, text: str) -> None:
        self.y -= SECTION_GAP
        self.line(text, HEADING_SIZE, bold=True)


def _clip(text: str | None) -> str:
    return (text or "")[:MAX_TEXT_CHARS]


def _draw_header(writer: _Writer, data: ReportData) -> None:
    writer.line("NeuroCare Screening Support - Report", TITLE_SIZE, bold=True)
    writer.line(f"Generated: {data.generated_at:%Y-%m-%d %H:%M}", SMALL_SIZE)
    writer.heading("Patient")
    writer.line(f"{data.patient_name} ({data.patient_code})")
    writer.line(f"Age: {data.patient_age}   Gender: {data.patient_gender}")
    writer.line(
        f"Scan date: {data.scan_date}   Sequence: {data.mri_sequence}   Plane: {data.plane}"
    )


def _draw_image(writer: _Writer, data: ReportData) -> None:
    if not data.image_bytes:
        return
    try:
        reader = ImageReader(io.BytesIO(data.image_bytes))
        width, height = reader.getSize()
    except Exception:  # noqa: BLE001
        logger.warning("report image could not be read")
        return
    scale = min(IMAGE_MAX_W / width, IMAGE_MAX_H / height)
    draw_w, draw_h = width * scale, height * scale
    writer.heading("Original image")
    writer.pdf.drawImage(reader, MARGIN, writer.y - draw_h, draw_w, draw_h)
    writer.y -= draw_h + SECTION_GAP


def _ai_lines(data: ReportData) -> list[str]:
    if data.analysis_error or data.predicted_class is None:
        return [AI_FAILED_TEXT]
    label = CLASS_LABELS[PredictedClass(data.predicted_class)]
    if data.detection == Detection.TUMOR_SUSPECTED:
        lines = ["Tumor suspected", f"AI suggestion: Possible {label}"]
    else:
        lines = ["No tumor suspected by AI"]
    lines.append(f"Model score: {data.score:.2f}   Model version: {data.model_version}")
    return lines


def _draw_ai_result(writer: _Writer, data: ReportData) -> None:
    writer.heading("AI result")
    for text in _ai_lines(data):
        writer.line(text)
    if data.is_low_confidence:
        writer.line(LOW_CONFIDENCE_WARNING, bold=True)


def _draw_review(writer: _Writer, data: ReportData) -> None:
    writer.heading("Doctor review")
    if not data.is_reviewed:
        writer.line(NO_REVIEW_TEXT)
        return
    decision = str(data.decision).replace("_", " ").capitalize()
    writer.line(f"Reviewed by: {data.doctor_name}")
    writer.line(f"Decision: {decision}")
    writer.line(f"Final impression: {_clip(data.final_impression)}")
    if data.disagree_reason:
        writer.line(f"Reason for disagreement: {_clip(data.disagree_reason)}")


def _draw_footer(writer: _Writer, data: ReportData) -> None:
    writer.y = DISCLAIMER_Y
    writer.line(DISCLAIMER, SMALL_SIZE)
    writer.pdf.setFont("Helvetica", SMALL_SIZE)
    version = data.model_version or "n/a"
    writer.pdf.drawString(MARGIN, FOOTER_Y, f"Model version: {version}")
    writer.pdf.drawRightString(PAGE_W - MARGIN, FOOTER_Y, "Page 1 of 1")


def _draw_watermark(pdf: canvas.Canvas) -> None:
    pdf.saveState()
    pdf.setFillColorRGB(*WATERMARK_RGB)
    pdf.setFillAlpha(WATERMARK_ALPHA)
    pdf.translate(PAGE_W / 2, PAGE_H / 2)
    pdf.rotate(WATERMARK_ANGLE)
    pdf.setFont("Helvetica-Bold", WATERMARK_SIZE)
    pdf.drawCentredString(0, 0, NOT_REVIEWED_WATERMARK)
    pdf.restoreState()


def build_report_pdf(data: ReportData) -> bytes:
    """Build a one page A4 report. Without a doctor review it carries a large watermark."""
    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    pdf.setTitle("NeuroCare Screening Report")
    writer = _Writer(pdf)
    _draw_header(writer, data)
    _draw_image(writer, data)
    _draw_ai_result(writer, data)
    _draw_review(writer, data)
    _draw_footer(writer, data)
    if not data.is_reviewed:
        _draw_watermark(pdf)
    pdf.showPage()
    pdf.save()
    return buffer.getvalue()


def ensure_allowed(user: User, is_reviewed: bool) -> None:
    """Technicians may only use reviewed reports. Enforced here, not in the UI."""
    if user.role == Role.TECHNICIAN and not is_reviewed:
        raise ApiError(
            403,
            "report_not_reviewed",
            "Technicians can only access reports that a doctor has reviewed.",
        )


def _read_image(scan: Scan) -> bytes | None:
    try:
        return storage_service.resolve(scan.file_path).read_bytes()
    except ApiError:
        return None


def _collect(db: Session, scan: Scan) -> ReportData:
    patient = db.get(Patient, scan.patient_id)
    prediction = scan_service.latest_prediction(db, scan.id)
    review = scan_service.latest_review(db, scan.id)
    doctor = db.get(User, review.doctor_id) if review else None
    data = ReportData(
        patient_code=patient.patient_code,
        patient_name=patient.full_name,
        patient_age=patient.age,
        patient_gender=patient.gender.value,
        scan_date=scan.scan_date,
        mri_sequence=str(scan.mri_sequence),
        plane=str(scan.plane),
        image_bytes=_read_image(scan),
        generated_at=datetime.now(),
        is_reviewed=review is not None,
        analysis_error=scan.error_message,
    )
    if prediction:
        data.model_version = prediction.model_version
        data.detection = prediction.detection
        data.predicted_class = prediction.predicted_class
        data.score = prediction.score
        data.is_low_confidence = prediction.is_low_confidence
    if review:
        data.doctor_name = doctor.full_name if doctor else "Unknown"
        data.decision = str(review.decision)
        data.final_impression = review.final_impression
        data.disagree_reason = review.disagree_reason
    return data


def _next_version(db: Session, scan_id: uuid.UUID) -> int:
    current = db.scalar(select(func.max(Report.version)).where(Report.scan_id == scan_id))
    return (current or 0) + 1


def create_report(db: Session, scan: Scan, user: User) -> Report:
    """Builds and stores a new report version. The caller audits and commits."""
    data = _collect(db, scan)
    ensure_allowed(user, data.is_reviewed)
    pdf_bytes = build_report_pdf(data)
    report = Report(
        scan_id=scan.id,
        generated_by=user.id,
        file_path=storage_service.save_bytes("reports", pdf_bytes, "pdf"),
        is_reviewed=data.is_reviewed,
        version=_next_version(db, scan.id),
    )
    db.add(report)
    db.flush()
    return report


def report_out(db: Session, report: Report) -> ReportOut:
    scan = db.get(Scan, report.scan_id)
    patient = db.get(Patient, scan.patient_id)
    author = db.get(User, report.generated_by)
    return _to_out(report, scan, patient, author)


def _to_out(report: Report, scan: Scan, patient: Patient, author: User) -> ReportOut:
    return ReportOut(
        id=report.id,
        scan_id=report.scan_id,
        patient_code=patient.patient_code,
        patient_name=patient.full_name,
        scan_date=scan.scan_date,
        generated_by_name=author.full_name,
        generated_at=report.created_at,
        is_reviewed=report.is_reviewed,
        version=report.version,
    )


def list_reports(
    db: Session, user: User, query: ReportListQuery
) -> tuple[list[ReportOut], int]:
    stmt = (
        select(Report, Scan, Patient, User)
        .join(Scan, Scan.id == Report.scan_id)
        .join(Patient, Patient.id == Scan.patient_id)
        .join(User, User.id == Report.generated_by)
    )
    if query.patient_id:
        stmt = stmt.where(Scan.patient_id == query.patient_id)
    if query.date_from:
        stmt = stmt.where(cast(Report.created_at, Date) >= query.date_from)
    if query.date_to:
        stmt = stmt.where(cast(Report.created_at, Date) <= query.date_to)
    if query.reviewed is not None:
        stmt = stmt.where(Report.is_reviewed.is_(query.reviewed))
    if user.role == Role.TECHNICIAN:
        stmt = stmt.where(Report.is_reviewed.is_(True))
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.execute(
        stmt.order_by(Report.created_at.desc())
        .offset((query.page - 1) * query.page_size)
        .limit(query.page_size)
    ).all()
    return [_to_out(*row) for row in rows], total