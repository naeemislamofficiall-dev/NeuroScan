"""Append-only audit trail. Call record() for every sensitive action."""

import uuid

from fastapi import Request
from sqlalchemy.orm import Session

from app.models import AuditLog
from app.models.enums import AuditAction


def client_ip(request: Request) -> str | None:
    return request.client.host if request.client else None


def record(
    db: Session,
    action: AuditAction,
    request: Request,
    user_id: uuid.UUID | None = None,
    target_type: str | None = None,
    target_id: str | None = None,
) -> None:
    """Adds the row to the session. The caller commits, so it shares the action's transaction."""
    db.add(
        AuditLog(
            user_id=user_id,
            action=action.value,
            target_type=target_type,
            target_id=target_id,
            ip_address=client_ip(request),
        )
    )
