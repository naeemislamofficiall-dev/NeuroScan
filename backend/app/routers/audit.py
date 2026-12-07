from typing import Annotated

from fastapi import APIRouter, Query

from app.core.errors import not_implemented
from app.core.permissions import AdminUser
from app.schemas.audit import AuditListQuery, AuditLogOut
from app.schemas.common import Page

router = APIRouter(prefix="/admin/audit", tags=["admin"])


@router.get("", response_model=Page[AuditLogOut])
def list_audit_logs(_: AdminUser, query: Annotated[AuditListQuery, Query()]) -> Page[AuditLogOut]:
    """Read only. TODO: filters, and format=csv for Export CSV (audit AUDIT_EXPORT)."""
    raise not_implemented()
