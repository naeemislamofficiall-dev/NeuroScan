from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import AuditLog, User
from app.models.enums import Role
from tests.conftest import PASSWORD

GENERIC = "Email or password is incorrect."


def test_login_success_sets_httponly_cookie_and_me_works(client, make_user, login):
    make_user(Role.ADMIN)
    response = login("admin@example.com")
    assert response.status_code == 200
    assert response.json()["role"] == "admin"
    assert "password_hash" not in response.json()
    cookie_header = response.headers["set-cookie"].lower()
    assert "httponly" in cookie_header and "samesite=lax" in cookie_header

    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == "admin@example.com"


def test_wrong_password_and_unknown_email_look_identical(client, make_user, login):
    make_user(Role.ADMIN)
    wrong_password = login("admin@example.com", "WrongPass123")
    unknown_email = login("nobody@example.com", "WrongPass123")
    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json()["error"]["message"] == GENERIC
    assert unknown_email.json()["error"]["message"] == GENERIC
    assert wrong_password.json()["error"]["code"] == "invalid_credentials"


def test_lockout_after_five_failures(client, db: Session, make_user, login):
    user = make_user(Role.TECHNICIAN)
    max_attempts = get_settings().login_max_attempts
    for _ in range(max_attempts - 1):
        assert login(user.email, "WrongPass123").status_code == 401
    locked = login(user.email, "WrongPass123")
    assert locked.status_code == 423
    assert locked.json()["error"]["code"] == "account_locked"
    assert "15 minutes" in locked.json()["error"]["message"]

    # Even the right password is refused while locked.
    assert login(user.email).status_code == 423

    db.refresh(user)
    user.locked_until = datetime.now(UTC) - timedelta(minutes=1)
    db.commit()
    assert login(user.email).status_code == 200


def test_successful_login_resets_failed_attempts(client, db: Session, make_user, login):
    user = make_user(Role.TECHNICIAN)
    login(user.email, "WrongPass123")
    login(user.email, "WrongPass123")
    assert login(user.email).status_code == 200
    db.refresh(user)
    assert user.failed_attempts == 0


def test_unauthenticated_is_401(client):
    for method, path in [
        ("get", "/api/auth/me"),
        ("get", "/api/patients"),
        ("get", "/api/scans/00000000-0000-0000-0000-000000000000/image"),
        ("get", "/api/scans/00000000-0000-0000-0000-000000000000/overlay"),
        ("get", "/api/scans/00000000-0000-0000-0000-000000000000/mask"),
        ("get", "/api/admin/audit"),
        ("get", "/api/dashboard/stats"),
    ]:
        response = getattr(client, method)(path)
        assert response.status_code == 401, path
        assert response.json()["error"]["code"] == "not_authenticated"


def test_tampered_cookie_is_401(client):
    client.cookies.set(get_settings().cookie_name, "not-a-real-token")
    assert client.get("/api/auth/me").status_code == 401


def test_logout_clears_session(client, make_user, login):
    make_user(Role.ADMIN)
    login("admin@example.com")
    assert client.post("/api/auth/logout").status_code == 200
    client.cookies.clear()
    assert client.get("/api/auth/me").status_code == 401


def test_inactive_user_cannot_log_in(client, make_user, login):
    make_user(Role.ADMIN, is_active=False)
    assert login("admin@example.com").status_code == 401


def test_change_password(client, db: Session, make_user, login):
    user = make_user(Role.ADMIN, must_change_password=True)
    login(user.email)

    # Everything except auth endpoints is blocked until the password is changed.
    blocked = client.get("/api/patients")
    assert blocked.status_code == 403
    assert blocked.json()["error"]["code"] == "password_change_required"

    wrong = client.post(
        "/api/auth/change-password",
        json={"current_password": "WrongPass123", "new_password": "BrandNewPass456"},
    )
    assert wrong.status_code == 400

    weak = client.post(
        "/api/auth/change-password",
        json={"current_password": PASSWORD, "new_password": "short1"},
    )
    assert weak.status_code == 422

    ok = client.post(
        "/api/auth/change-password",
        json={"current_password": PASSWORD, "new_password": "BrandNewPass456"},
    )
    assert ok.status_code == 200
    db.refresh(user)
    assert user.must_change_password is False
    assert client.get("/api/patients").status_code == 501  # allowed through, not built yet


def test_auth_events_are_audited(client, db: Session, make_user, login):
    user = make_user(Role.ADMIN)
    login(user.email, "WrongPass123")
    login(user.email)
    client.post("/api/auth/logout")
    actions = [row.action for row in db.scalars(select(AuditLog).order_by(AuditLog.created_at))]
    assert {"login_failed", "login", "logout"} <= set(actions)
    assert db.scalar(select(User).where(User.email == user.email)) is not None
