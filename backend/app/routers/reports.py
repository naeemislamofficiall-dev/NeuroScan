import uuid
from typing import Annotated

from fastapi import APIRouter, Query, Request
from fastapi.responses import FileResponse

from app.core.errors import ApiError
from app.core.permissions import AnyUser, DbSession
from app.models import Report
from app.models.enums import AuditAction
from app.schemas.common import Page
from app.schemas.report import ReportListQuery, ReportOut
from app.services import audit_service, report_service, storage_service

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("", response_model=Page[ReportOut])
def list_reports(
    user: AnyUser, db: DbSession, query: Annotated[ReportListQuery, Query()]
) -> Page[ReportOut]:
    items, total = report_service.list_reports(db, user, query)
    return Page[ReportOut](
        items=items, total=total, page=query.page, page_size=query.page_size
    )


@router.get("/{report_id}/download", response_class=FileResponse)
def download_report(
    user: AnyUser, db: DbSession, request: Request, report_id: uuid.UUID
) -> FileResponse:
    report = db.get(Report, report_id)
    if report is None:
        raise ApiError(404, "report_not_found", "Report not found.")
    report_service.ensure_allowed(user, report.is_reviewed)
    audit_service.record(
        db, AuditAction.REPORT_DOWNLOAD, request, user.id, "report", str(report.id)
    )
    db.commit()
    return FileResponse(
        storage_service.resolve(report.file_path),
        media_type="application/pdf",
        filename=f"neurocare-report-{report.id}.pdf",
    )