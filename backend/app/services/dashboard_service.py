from datetime import UTC, datetime, timedelta

from sqlalchemy import and_, select
from sqlalchemy.orm import Session

from app.models import Patient, Prediction, Scan
from app.models.enums import Detection, ScanStatus
from app.schemas.dashboard import DashboardStats, VolumeDay
from app.services import scan_service

RECENT_LIMIT = 10
WEEK_DAYS = 7
MONTH_DAYS = 30


def _summaries(db: Session, scans: list[Scan]) -> list:
    return [scan_service.summary_out(db, s, db.get(Patient, s.patient_id)) for s in scans]


def _trend(current: int, previous: int) -> float | None:
    if previous == 0:
        return None if current == 0 else 100.0
    return round((current - previous) / previous * 100, 1)


def build_stats(db: Session) -> DashboardStats:
    today = datetime.now(UTC).date()
    week_start = today - timedelta(days=WEEK_DAYS - 1)
    prev_start = week_start - timedelta(days=WEEK_DAYS)
    month_start = today - timedelta(days=MONTH_DAYS - 1)

    rows = db.execute(
        select(
            Scan.created_at,
            Scan.status,
            Prediction.detection,
            Prediction.predicted_class,
            Prediction.is_low_confidence,
        ).outerjoin(Prediction, and_(Prediction.scan_id == Scan.id, Prediction.is_latest.is_(True)))
    ).all()
    patient_dates = [
        c.date()
        for c in db.scalars(select(Patient.created_at).where(Patient.is_archived.is_(False)))
    ]

    volume = {week_start + timedelta(days=i): [0, 0, 0] for i in range(WEEK_DAYS)}
    classes: dict[str, int] = {}
    cnt = {"scans": [0, 0], "pending": [0, 0], "flagged": [0, 0]}
    todays = pending = suspected_today = low_pending = total = flagged = 0

    for created, status, detection, pclass, low in rows:
        day = created.date()
        is_pending = status == ScanStatus.PENDING_REVIEW
        is_flagged = detection == Detection.TUMOR_SUSPECTED
        total += 1
        pending += is_pending
        flagged += is_flagged
        if day == today:
            todays += 1
            suspected_today += is_flagged
        if is_pending and low:
            low_pending += 1
        if pclass is not None and day >= month_start:
            classes[pclass.value] = classes.get(pclass.value, 0) + 1
        if day in volume:
            volume[day][0] += 1
            volume[day][1] += status == ScanStatus.REVIEWED
            volume[day][2] += is_flagged
        slot = 0 if week_start <= day <= today else 1 if prev_start <= day < week_start else None
        if slot is not None:
            cnt["scans"][slot] += 1
            cnt["pending"][slot] += is_pending
            cnt["flagged"][slot] += is_flagged

    p_cur = sum(1 for d in patient_dates if week_start <= d <= today)
    p_prev = sum(1 for d in patient_dates if prev_start <= d < week_start)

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
        tumor_suspected_today=suspected_today,
        total_patients=len(patient_dates),
        low_confidence_pending=low_pending,
        total_scans=total,
        ai_flagged=flagged,
        scans_trend=_trend(*cnt["scans"]),
        pending_trend=_trend(*cnt["pending"]),
        flagged_trend=_trend(*cnt["flagged"]),
        patients_trend=_trend(p_cur, p_prev),
        recent_scans=_summaries(db, list(recent)),
        pending_review_scans=_summaries(db, list(waiting)),
        weekly_volume=[
            VolumeDay(date=d, total=v[0], reviewed=v[1], suspected=v[2]) for d, v in volume.items()
        ],
        weekly_classes=classes,
    )
