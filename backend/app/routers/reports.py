import uuid
from typing import Annotated

from fastapi import APIRouter, Query
from fastapi.responses import FileResponse

from app.core.errors import not_implemented
from app.core.permissions import AnyUser
from app.schemas.common import Page
from app.schemas.report import ReportListQuery, ReportOut

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("", response_model=Page[ReportOut])
def list_reports(_: AnyUser, query: Annotated[ReportListQuery, Query()]) -> Page[ReportOut]:
    raise not_implemented()


@router.get("/{report_id}/download", response_class=FileResponse)
def download_report(_: AnyUser, report_id: uuid.UUID) -> FileResponse:
    """TODO: audit REPORT_DOWNLOAD. Technician may only download reviewed reports."""
    raise not_implemented()
