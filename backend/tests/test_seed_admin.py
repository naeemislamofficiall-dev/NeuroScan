import pytest
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import User
from app.models.enums import Role
from scripts import seed_admin


@pytest.fixture
def seed_env(monkeypatch: pytest.MonkeyPatch, db: Session):
    monkeypatch.setenv("SEED_ADMIN_EMAIL", "First.Admin@Example.com")
    monkeypatch.setenv("SEED_ADMIN_PASSWORD", "SeedPass12345")
    get_settings.cache_clear()
    monkeypatch.setattr(seed_admin, "get_session_factory", lambda: lambda: db)
    monkeypatch.setattr(db, "close", lambda: None)


def test_seed_creates_admin_once(seed_env, db: Session):
    assert seed_admin.main() == 0
    assert seed_admin.main() == 0
    admins = db.query(User).filter(User.role == Role.ADMIN).all()
    assert len(admins) == 1
    assert admins[0].email == "first.admin@example.com"
    assert admins[0].password_hash != "SeedPass12345"


def test_seed_refuses_weak_password(monkeypatch: pytest.MonkeyPatch, db: Session):
    monkeypatch.setenv("SEED_ADMIN_PASSWORD", "short")
    get_settings.cache_clear()
    assert seed_admin.main() == 1
