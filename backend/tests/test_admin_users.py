"""Admin user management and the audit log."""

from sqlalchemy import select

from app.models import AuditLog
from app.models.enums import AuditAction, Role

NEW_USER = {
    "full_name": "New Person",
    "email": "new.person@example.com",
    "role": "technician",
    "temporary_password": "TempPass12345",
}


def _admin_session(make_user, login):
    admin = make_user(Role.ADMIN)
    assert login(admin.email).status_code == 200
    return admin


def test_list_users_returns_a_page(client, make_user, login):
    _admin_session(make_user, login)
    body = client.get("/api/admin/users").json()
    assert body["total"] == 1
    assert body["items"][0]["role"] == "admin"


def test_create_user_must_change_password(client, make_user, login, db):
    _admin_session(make_user, login)
    response = client.post("/api/admin/users", json=NEW_USER)
    assert response.status_code == 201
    assert response.json()["must_change_password"] is True
    actions = db.scalars(select(AuditLog.action)).all()
    assert AuditAction.USER_CREATE.value in actions
    assert login(NEW_USER["email"], NEW_USER["temporary_password"]).status_code == 200
    blocked = client.get("/api/patients")
    assert blocked.status_code == 403
    assert blocked.json()["error"]["code"] == "password_change_required"


def test_duplicate_email_is_refused(client, make_user, login):
    _admin_session(make_user, login)
    client.post("/api/admin/users", json=NEW_USER)
    again = client.post("/api/admin/users", json={**NEW_USER, "email": "NEW.person@example.com"})
    assert again.status_code == 409
    assert again.json()["error"]["code"] == "email_taken"


def test_only_admin_can_manage_users_and_read_audit(client, make_user, login):
    tech = make_user(Role.TECHNICIAN)
    login(tech.email)
    assert client.get("/api/admin/users").status_code == 403
    assert client.post("/api/admin/users", json=NEW_USER).status_code == 403
    assert client.get("/api/admin/audit").status_code == 403


def test_admin_cannot_deactivate_or_demote_self(client, make_user, login):
    admin = _admin_session(make_user, login)
    off = client.put(f"/api/admin/users/{admin.id}", json={"is_active": False})
    assert off.status_code == 400
    assert off.json()["error"]["code"] == "cannot_deactivate_self"
    demote = client.put(f"/api/admin/users/{admin.id}", json={"role": "technician"})
    assert demote.status_code == 400


def test_change_role_and_audit(client, make_user, login, db):
    _admin_session(make_user, login)
    tech = make_user(Role.TECHNICIAN)
    response = client.put(f"/api/admin/users/{tech.id}", json={"role": "radiologist"})
    assert response.status_code == 200
    assert response.json()["role"] == "radiologist"
    assert AuditAction.USER_CHANGE.value in db.scalars(select(AuditLog.action)).all()


def test_password_reset_forces_change_and_clears_lock(client, make_user, login):
    _admin_session(make_user, login)
    tech = make_user(Role.TECHNICIAN, failed_attempts=3)
    response = client.put(
        f"/api/admin/users/{tech.id}", json={"temporary_password": "ResetPass12345"}
    )
    assert response.status_code == 200
    assert response.json()["must_change_password"] is True
    assert login(tech.email, "ResetPass12345").status_code == 200


def test_unknown_user_is_404(client, make_user, login):
    _admin_session(make_user, login)
    missing = "00000000-0000-0000-0000-000000000000"
    assert client.put(f"/api/admin/users/{missing}", json={"is_active": False}).status_code == 404


def test_audit_filter_and_csv_export(client, make_user, login, db):
    _admin_session(make_user, login)
    listing = client.get("/api/admin/audit", params={"action": "login"}).json()
    assert listing["total"] >= 1
    assert {item["action"] for item in listing["items"]} == {"login"}

    csv_response = client.get("/api/admin/audit", params={"format": "csv"})
    assert csv_response.status_code == 200
    assert csv_response.headers["content-type"].startswith("text/csv")
    assert csv_response.text.splitlines()[0].startswith("time,user,action")
    assert AuditAction.AUDIT_EXPORT.value in db.scalars(select(AuditLog.action)).all()
