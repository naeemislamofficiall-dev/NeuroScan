import uuid
from datetime import date
from typing import Annotated

from fastapi import APIRouter, File, Form, UploadFile
from fastapi.responses import FileResponse

from app.core.errors import not_implemented
from app.core.permissions import AdminUser, AnyUser, RadiologistUser
from app.models.enums import MriSequence, ScanPlane
from app.schemas.common import MessageResponse
from app.schemas.review import ReviewCreate
from app.schemas.scan import ReviewOut, ScanDetail

router = APIRouter(prefix="/scans", tags=["scans"])


@router.post("", response_model=ScanDetail, status_code=201)
def upload_scan(
    _: AnyUser,
    patient_id: Annotated[uuid.UUID, Form()],
    scan_date: Annotated[date, Form()],
    file: Annotated[UploadFile, File()],
    mri_sequence: Annotated[MriSequence, Form()] = MriSequence.UNKNOWN,
    plane: Annotated[ScanPlane, Form()] = ScanPlane.UNKNOWN,
    acknowledge_warnings: Annotated[bool, Form()] = False,
) -> ScanDetail:
    """TODO: validate extension AND content, size, min 128 px, hash warning, then analyze.

    Use services.storage_service.save_bytes and services.inference_service.predictor().
    """
    raise not_implemented()


@router.get("/{scan_id}", response_model=ScanDetail)
def get_scan(_: AnyUser, scan_id: uuid.UUID) -> ScanDetail:
    """TODO: scan, latest prediction, review. Audit RESULT_VIEW."""
    raise not_implemented()


@router.get("/{scan_id}/image", response_class=FileResponse)
def get_scan_image(_: AnyUser, scan_id: uuid.UUID) -> FileResponse:
    """Login required. TODO: stream the file via storage_service.resolve."""
    raise not_implemented()


@router.get("/{scan_id}/overlay", response_class=FileResponse)
def get_scan_overlay(_: AnyUser, scan_id: uuid.UUID) -> FileResponse:
    raise not_implemented()


@router.get("/{scan_id}/mask", response_class=FileResponse)
def get_scan_mask(_: AnyUser, scan_id: uuid.UUID) -> FileResponse:
    raise not_implemented()


@router.post("/{scan_id}/reanalyze", response_model=ScanDetail)
def reanalyze_scan(_: AdminUser, scan_id: uuid.UUID) -> ScanDetail:
    """TODO: new prediction row, old one gets is_latest = false. Audit SCAN_REANALYZE."""
    raise not_implemented()


@router.post("/{scan_id}/review", response_model=ReviewOut, status_code=201)
def save_review(_: RadiologistUser, scan_id: uuid.UUID, body: ReviewCreate) -> ReviewOut:
    """Only a Radiologist may save. TODO: new Review row, status reviewed, audit REVIEW_SAVE."""
    raise not_implemented()


@router.post("/{scan_id}/report", status_code=201)
def generate_report(_: AnyUser, scan_id: uuid.UUID) -> MessageResponse:
    """TODO: Technician only gets reviewed reports (guide section 5). Audit REPORT_GENERATE."""
    raise not_implemented()
