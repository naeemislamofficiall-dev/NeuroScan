"""Runs only against PostgreSQL after `alembic upgrade head` (CI does this)."""

import os

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session

from app.models import AuditLog

DATABASE_URL = os.environ.get("DATABASE_URL", "")

pytestmark = pytest.mark.skipif(
    not DATABASE_URL.startswith("postgresql"), reason="needs PostgreSQL"
)


def test_audit_log_blocks_update_and_delete():
    engine = create_engine(DATABASE_URL)
    with Session(engine) as session:
        session.add(AuditLog(action="login"))
        session.commit()
        for statement in ("UPDATE audit_logs SET action = 'x'", "DELETE FROM audit_logs"):
            with pytest.raises(DBAPIError):
                session.execute(text(statement))
            session.rollback()
    engine.dispose()
