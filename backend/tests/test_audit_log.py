import pytest
from sqlalchemy.orm import Session

from app.models import AuditLog
from app.models.audit_log import AuditLogImmutableError


def test_audit_rows_cannot_be_updated_or_deleted(db: Session):
    row = AuditLog(action="login")
    db.add(row)
    db.commit()

    row.action = "tampered"
    with pytest.raises(AuditLogImmutableError):
        db.commit()
    db.rollback()

    db.delete(row)
    with pytest.raises(AuditLogImmutableError):
        db.commit()
