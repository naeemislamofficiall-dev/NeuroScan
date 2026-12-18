import uuid
from typing import Annotated

from fastapi import APIRouter, Query, Request
from sqlalchemy import func, select

from app.core.errors import ApiError
from app.core.permissions import AdminUser, AnyUser, DbSession
from app.models import Patient, Scan
from app.models.enums import AuditAction
from app.schemas.common import Page
from app.schemas.patient import (
    PatientCreate,
    PatientDetail,
    PatientListQuery,
    PatientOut,
    PatientUpdate,
)
from app.services import audit_service, patient_service, scan_service

router = APIRouter(prefix="/patients", tags=["patients"])


def _active_or_404(db: DbSession, patient_id: uuid.UUID) -> Patient:
    patient = patient_service.get_active(db, patient_id)
    if patient is None:
        raise ApiError(404, "patient_not_found", "Patient not found.")
    return patient


@router.get("", response_model=Page[PatientOut])
def list_patients(
    _: AnyUser, db: DbSession, query: Annotated[PatientListQuery, Query()]
) -> Page[PatientOut]:
    patients, total = patient_service.search(db, query)
    return Page(
        items=[patient_service.to_out(db, p) for p in patients],
        total=total,
        page=query.page,
        page_size=query.page_size,
    )


@router.post("", response_model=PatientOut, status_code=201)
def create_patient(
    user: AnyUser,
    db: DbSession,
    request: Request,
    body: PatientCreate,
    confirm_duplicate: bool = False,
) -> PatientOut:
    if not confirm_duplicate:
        duplicate = db.scalar(
            select(Patient.id)
            .where(
                func.lower(Patient.full_name) == body.full_name.strip().lower(),
                Patient.age == body.age,
                Patient.phone == body.phone,
                Patient.is_archived.is_(False),
            )
            .limit(1)
        )
        if duplicate is not None:
            raise ApiError(
                409,
                "possible_duplicate",
                "A patient with the same name, age and phone may already exist.",
            )
    patient = Patient(patient_code=patient_service.next_patient_code(db), **body.model_dump())
    db.add(patient)
    db.flush()
    audit_service.record(
        db, AuditAction.PATIENT_CREATE, request, user.id, "patient", str(patient.id)
    )
    db.commit()
    return patient_service.to_out(db, patient)


@router.get("/{patient_id}", response_model=PatientDetail)
def get_patient(_: AnyUser, db: DbSession, patient_id: uuid.UUID) -> PatientDetail:
    patient = _active_or_404(db, patient_id)
    scans = db.scalars(
        select(Scan).where(Scan.patient_id == patient.id).order_by(Scan.created_at.desc())
    ).all()
    out = patient_service.to_out(db, patient)
    return PatientDetail(
        **out.model_dump(), scans=[scan_service.summary_out(db, s, patient) for s in scans]
    )


@router.put("/{patient_id}", response_model=PatientOut)
def update_patient(
    user: AnyUser, db: DbSession, request: Request, patient_id: uuid.UUID, body: PatientUpdate
) -> PatientOut:
    patient = _active_or_404(db, patient_id)
    for field, value in body.model_dump().items():
        setattr(patient, field, value)
    audit_service.record(db, AuditAction.PATIENT_EDIT, request, user.id, "patient", str(patient.id))
    db.commit()
    return patient_service.to_out(db, patient)


@router.post("/{patient_id}/archive", response_model=PatientOut)
def archive_patient(
    user: AdminUser, db: DbSession, request: Request, patient_id: uuid.UUID
) -> PatientOut:
    """Archive, never delete. Archived patients leave normal lists."""
    patient = _active_or_404(db, patient_id)
    patient.is_archived = True
    audit_service.record(
        db, AuditAction.PATIENT_ARCHIVE, request, user.id, "patient", str(patient.id)
    )
    db.commit()
    return patient_service.to_out(db, patient)
