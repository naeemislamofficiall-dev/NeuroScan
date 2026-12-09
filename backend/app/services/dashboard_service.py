from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Patient, Prediction, Scan
from app.models.enums import Detection, ScanStatus
from app.schemas.dashboard import DashboardStats
from app.services import scan_service

RECENT_LIMIT = 10


def _summaries(db: Session, scans: list[Scan]) -> list:
    return [scan_service.summary_out(db, s, db.get(Patient, s.patient_id)) for s in scans]


def build_stats(db: Session) -> DashboardStats:
    today = datetime.now(UTC).date()
    created_today = func.date(Scan.created_at) == today
    todays = db.scalar(select(func.count(Scan.id)).where(created_today)) or 0
    pending = (
        db.scalar(select(func.count(Scan.id)).where(Scan.status == ScanStatus.PENDING_REVIEW)) or 0
    )
    suspected = (
        db.scalar(
            select(func.count(func.distinct(Scan.id)))
            .join(Prediction, Prediction.scan_id == Scan.id)
            .where(
                created_today,
                Prediction.is_latest.is_(True),
                Prediction.detection == Detection.TUMOR_SUSPECTED,
            )
        )
        or 0
    )
    patients = db.scalar(select(func.count(Patient.id)).where(Patient.is_archived.is_(False))) or 0
    recent = db.scalars(select(Scan).order_by(Scan.created_at.desc()).limit(RECENT_LIMIT)).all()
    waiting = db.scalars(
        select(Scan)
        .where(Scan.status == ScanStatus.PENDING_REVIEW)
        .order_by(Scan.created_at.asc())
        .limit(RECENT_LIMIT)
    ).all()
    return DashboardStats(
        todays_scans=todays,
        pending_review=pending,
        tumor_suspected_today=suspected,
        total_patients=patients,
        recent_scans=_summaries(db, list(recent)),
        pending_review_scans=_summaries(db, list(waiting)),
    )
