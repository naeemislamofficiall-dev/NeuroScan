"""Append-only audit trail. Call record() for every sensitive action."""

import csv
import io
import uuid
from datetime import time, timedelta

from fastapi import Request
from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.models import AuditLog, User
from app.models.enums import AuditAction
from app.schemas.audit import AuditListQuery, AuditLogOut

MAX_EXPORT_ROWS = 10_000
CSV_HEADER = ["time", "user", "action", "target_type", "target_id", "ip_address"]
CSV_FORMULA_PREFIXES = ("=", "+", "-", "@")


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


def _filtered(query: AuditListQuery) -> Select:
    stmt = select(AuditLog, User.full_name).outerjoin(User, User.id == AuditLog.user_id)
    if query.user_id:
        stmt = stmt.where(AuditLog.user_id == query.user_id)
    if query.action:
        stmt = stmt.where(AuditLog.action == query.action)
    if query.date_from:
        stmt = stmt.where(AuditLog.created_at >= query.date_from)
    if query.date_to:
        end = query.date_to
        if end.time() == time.min:
            stmt = stmt.where(AuditLog.created_at < end + timedelta(days=1))
        else:
            stmt = stmt.where(AuditLog.created_at <= end)
    return stmt.order_by(AuditLog.created_at.desc())


def _to_out(log: AuditLog, user_name: str | None) -> AuditLogOut:
    return AuditLogOut(
        id=log.id,
        created_at=log.created_at,
        user_id=log.user_id,
        user_name=user_name,
        action=log.action,
        target_type=log.target_type,
        target_id=log.target_id,
        ip_address=log.ip_address,
    )


def list_logs(db: Session, query: AuditListQuery) -> tuple[list[AuditLogOut], int]:
    stmt = _filtered(query)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.execute(stmt.offset((query.page - 1) * query.page_size).limit(query.page_size)).all()
    return [_to_out(log, name) for log, name in rows], total


def _safe_cell(value: object) -> str:
    """Stops spreadsheet formula injection when the CSV is opened in Excel."""
    text = "" if value is None else str(value)
    return f"'{text}" if text.startswith(CSV_FORMULA_PREFIXES) else text


def export_csv(db: Session, query: AuditListQuery) -> str:
    rows = db.execute(_filtered(query).limit(MAX_EXPORT_ROWS)).all()
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(CSV_HEADER)
    for log, name in rows:
        writer.writerow(
            [
                _safe_cell(log.created_at.isoformat()),
                _safe_cell(name),
                _safe_cell(log.action),
                _safe_cell(log.target_type),
                _safe_cell(log.target_id),
                _safe_cell(log.ip_address),
            ]
        )
    return buffer.getvalue()
