from typing import Annotated

from fastapi import APIRouter, Query, Request
from fastapi.responses import Response

from app.core.permissions import AdminUser, DbSession
from app.models.enums import AuditAction
from app.schemas.audit import AuditListQuery, AuditLogOut
from app.schemas.common import Page
from app.services import audit_service

router = APIRouter(prefix="/admin/audit", tags=["admin"])


@router.get("", response_model=None)
def list_audit_logs(
    admin: AdminUser,
    db: DbSession,
    request: Request,
    query: Annotated[AuditListQuery, Query()],
) -> Page[AuditLogOut] | Response:
    """Read only. format=csv downloads the export and writes AUDIT_EXPORT."""
    if query.format == "csv":
        content = audit_service.export_csv(db, query)
        audit_service.record(db, AuditAction.AUDIT_EXPORT, request, admin.id, "audit_log")
        db.commit()
        return Response(
            content=content,
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="audit-log.csv"'},
        )
    items, total = audit_service.list_logs(db, query)
    return Page[AuditLogOut](
        items=items, total=total, page=query.page, page_size=query.page_size
    )