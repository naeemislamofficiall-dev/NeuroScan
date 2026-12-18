import uuid

import pytest

from app.models.enums import Role

SOME_ID = str(uuid.uuid4())

# (method, path, roles allowed past the role check)
ROLE_RULES = [
    ("post", f"/api/patients/{SOME_ID}/archive", {Role.ADMIN}),
    ("post", f"/api/scans/{SOME_ID}/reanalyze", {Role.ADMIN}),
    ("post", f"/api/scans/{SOME_ID}/review", {Role.RADIOLOGIST}),
    ("get", "/api/admin/users", {Role.ADMIN}),
    ("get", "/api/admin/audit", {Role.ADMIN}),
    ("get", "/api/patients", {Role.ADMIN, Role.TECHNICIAN, Role.RADIOLOGIST}),
    ("get", "/api/dashboard/stats", {Role.ADMIN, Role.TECHNICIAN, Role.RADIOLOGIST}),
]
REVIEW_BODY = {
    "decision": "agree",
    "final_impression": "Consistent with AI suggestion.",
}


@pytest.mark.parametrize("role", list(Role))
@pytest.mark.parametrize(("method", "path", "allowed"), ROLE_RULES)
def test_role_matrix(client, make_user, login, role, method, path, allowed):
    make_user(role)
    login(f"{role.value}@example.com")
    kwargs = {"json": REVIEW_BODY} if path.endswith("/review") else {}
    response = getattr(client, method)(path, **kwargs)
    if role in allowed:
        # Passed the role check. The random id may then give 404 or 422, never 401/403.
        assert response.status_code not in (401, 403), (role, path)
    else:
        assert response.status_code == 403, (role, path)
        assert response.json()["error"]["code"] == "forbidden"


def test_admin_and_technician_cannot_save_review(client, make_user, login):
    for role in (Role.ADMIN, Role.TECHNICIAN):
        make_user(role)
        login(f"{role.value}@example.com")
        response = client.post(f"/api/scans/{SOME_ID}/review", json=REVIEW_BODY)
        assert response.status_code == 403


def test_disagree_requires_reason(client, make_user, login):
    make_user(Role.RADIOLOGIST)
    login("radiologist@example.com")
    response = client.post(
        f"/api/scans/{SOME_ID}/review",
        json={"decision": "disagree", "final_impression": "Different finding."},
    )
    assert response.status_code == 422


def test_errors_never_leak_internals(client, make_user, login):
    make_user(Role.ADMIN)
    login("admin@example.com")
    response = client.get("/api/patients/not-a-uuid")
    body = response.json()
    assert response.status_code == 422
    assert set(body["error"]) == {"code", "message", "correlation_id"}
    assert "Traceback" not in response.text
    assert response.headers["x-correlation-id"] == body["error"]["correlation_id"]
