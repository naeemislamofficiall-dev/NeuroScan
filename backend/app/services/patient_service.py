"""Patient queries. Archived patients never appear in normal lists."""

import uuid
from datetime import UTC, datetime

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import Patient, Scan
from app.schemas.patient import PatientListQuery, PatientOut

CODE_SEQUENCE_DIGITS = 5


def next_patient_code(db: Session, year: int | None = None) -> str:
    """NC-2026-00001 style code. Sequence restarts each year."""
    year = year or datetime.now(UTC).year
    prefix = f"NC-{year}-"
    last = db.scalar(
        select(Patient.patient_code)
        .where(Patient.patient_code.like(f"{prefix}%"))
        .order_by(Patient.patient_code.desc())
        .limit(1)
    )
    sequence = int(last.removeprefix(prefix)) + 1 if last else 1
    return f"{prefix}{sequence:0{CODE_SEQUENCE_DIGITS}d}"


def to_out(db: Session, patient: Patient) -> PatientOut:
    total, last_scan = db.execute(
        select(func.count(Scan.id), func.max(Scan.created_at)).where(Scan.patient_id == patient.id)
    ).one()
    out = PatientOut.model_validate(patient)
    out.total_scans = total
    out.last_scan_at = last_scan
    return out


def search(db: Session, query: PatientListQuery) -> tuple[list[Patient], int]:
    stmt = select(Patient).where(Patient.is_archived.is_(False))
    if query.q:
        like = f"%{query.q.lower()}%"
        stmt = stmt.where(
            or_(
                func.lower(Patient.full_name).like(like),
                func.lower(Patient.patient_code).like(like),
                func.lower(func.coalesce(Patient.phone, "")).like(like),
            )
        )
    if query.gender:
        stmt = stmt.where(Patient.gender == query.gender)
    if query.date_from:
        stmt = stmt.where(func.date(Patient.created_at) >= query.date_from)
    if query.date_to:
        stmt = stmt.where(func.date(Patient.created_at) <= query.date_to)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    page = db.scalars(
        stmt.order_by(Patient.created_at.desc())
        .offset((query.page - 1) * query.page_size)
        .limit(query.page_size)
    ).all()
    return list(page), total


def get_active(db: Session, patient_id: uuid.UUID) -> Patient | None:
    patient = db.get(Patient, patient_id)
    return patient if patient and not patient.is_archived else None
