import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Uuid, event, func
from sqlalchemy.orm import Mapped, Mapper, mapped_column

from app.models.base import Base, IdMixin


class AuditLog(IdMixin, Base):
    """Append only. No updated_at, because a row never changes."""

    __tablename__ = "audit_logs"

    # Null for events with no known user, such as a login for an unknown email.
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("users.id"), nullable=True, index=True
    )
    action: Mapped[str] = mapped_column(String(48), index=True)
    target_type: Mapped[str | None] = mapped_column(String(32), nullable=True)
    target_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )


class AuditLogImmutableError(RuntimeError):
    pass


@event.listens_for(AuditLog, "before_update")
@event.listens_for(AuditLog, "before_delete")
def _block_audit_changes(_mapper: Mapper, _connection: object, _target: AuditLog) -> None:
    raise AuditLogImmutableError("audit_logs is append only")
