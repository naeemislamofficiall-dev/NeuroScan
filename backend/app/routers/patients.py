import uuid
from typing import Annotated

from fastapi import APIRouter, Query

from app.core.errors import not_implemented
from app.core.permissions import AdminUser, AnyUser
from app.schemas.common import MessageResponse, Page
from app.schemas.patient import (
    PatientCreate,
    PatientDetail,
    PatientListQuery,
    PatientOut,
    PatientUpdate,
)

router = APIRouter(prefix="/patients", tags=["patients"])


@router.get("", response_model=Page[PatientOut])
def list_patients(_: AnyUser, query: Annotated[PatientListQuery, Query()]) -> Page[PatientOut]:
    """TODO: search (min 2 chars), filters, 20 per page, hide archived."""
    raise not_implemented()


@router.post("", response_model=PatientOut, status_code=201)
def create_patient(_: AnyUser, body: PatientCreate) -> PatientOut:
    """TODO: patient_code NC-YYYY-00001, duplicate warning, audit PATIENT_CREATE."""
    raise not_implemented()


@router.get("/{patient_id}", response_model=PatientDetail)
def get_patient(_: AnyUser, patient_id: uuid.UUID) -> PatientDetail:
    raise not_implemented()


@router.put("/{patient_id}", response_model=PatientOut)
def update_patient(_: AnyUser, patient_id: uuid.UUID, body: PatientUpdate) -> PatientOut:
    """TODO: audit PATIENT_EDIT. patient_code is never editable."""
    raise not_implemented()


@router.post("/{patient_id}/archive", response_model=MessageResponse)
def archive_patient(_: AdminUser, patient_id: uuid.UUID) -> MessageResponse:
    """TODO: set is_archived, audit PATIENT_ARCHIVE. Archive, never delete."""
    raise not_implemented()
