"""PDF reports: roles, versions, reviewed flag, audit."""

import io

import pytest
from PIL import Image
from sqlalchemy import select

from app.models import AuditLog, Prediction
from app.models.enums import Role

PATIENT = {"full_name": "Report Patient", "age": 50, "gender": "male"}
REVIEW = {"decision": "agree", "final_impression": "Consistent with the AI suggestion."}


@pytest.fixture
def users(make_user):
    return [make_user(role) for role in Role]


def _png() -> bytes:
    buffer = io.BytesIO()
    Image.new("L", (160, 160), 90).save(buffer, format="PNG")
    return buffer.getvalue()


def _as(client, login, role: Role) -> None:
    client.post("/api/auth/logout")
    client.cookies.clear()
    assert login(f"{role.value}@example.com").status_code == 200


def _new_scan(client, login) -> str:
    _as(client, login, Role.ADMIN)
    patient = client.post("/api/patients", json=PATIENT).json()
    upload = client.post(
        "/api/scans",
        data={"patient_id": patient["id"], "scan_date": "2026-01-15"},
        files={"file": ("scan.png", _png(), "image/png")},
    )
    assert upload.status_code == 201
    return upload.json()["id"]


def _review(client, login, scan_id: str) -> None:
    _as(client, login, Role.RADIOLOGIST)
    assert client.post(f"/api/scans/{scan_id}/review", json=REVIEW).status_code == 201


def test_unreviewed_report_downloads_and_is_audited(client, users, login, db):
    scan_id = _new_scan(client, login)
    response = client.post(f"/api/scans/{scan_id}/report")
    assert response.status_code == 201
    report = response.json()
    assert report["is_reviewed"] is False
    assert report["version"] == 1

    pdf = client.get(f"/api/reports/{report['id']}/download")
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content.startswith(b"%PDF")

    assert client.get("/api/reports").json()["total"] == 1
    assert client.get("/api/reports", params={"reviewed": "true"}).json()["total"] == 0
    actions = db.scalars(select(AuditLog.action)).all()
    assert "report_generate" in actions
    assert "report_download" in actions


def test_new_version_after_review_is_marked_reviewed(client, users, login):
    scan_id = _new_scan(client, login)
    assert client.post(f"/api/scans/{scan_id}/report").json()["version"] == 1
    _review(client, login, scan_id)
    second = client.post(f"/api/scans/{scan_id}/report").json()
    assert second["version"] == 2
    assert second["is_reviewed"] is True


def test_technician_only_gets_reviewed_reports(client, users, login):
    scan_id = _new_scan(client, login)
    unreviewed = client.post(f"/api/scans/{scan_id}/report").json()

    _as(client, login, Role.TECHNICIAN)
    blocked = client.post(f"/api/scans/{scan_id}/report")
    assert blocked.status_code == 403
    assert blocked.json()["error"]["code"] == "report_not_reviewed"
    assert client.get(f"/api/reports/{unreviewed['id']}/download").status_code == 403
    assert client.get("/api/reports").json()["total"] == 0

    _review(client, login, scan_id)
    _as(client, login, Role.TECHNICIAN)
    allowed = client.post(f"/api/scans/{scan_id}/report")
    assert allowed.status_code == 201
    assert client.get(f"/api/reports/{allowed.json()['id']}/download").status_code == 200
    assert client.get("/api/reports").json()["total"] == 1


def test_report_for_scan_without_ai_result(client, users, login, db):
    scan_id = _new_scan(client, login)
    db.query(Prediction).delete()
    db.commit()
    response = client.post(f"/api/scans/{scan_id}/report")
    assert response.status_code == 201
    pdf = client.get(f"/api/reports/{response.json()['id']}/download")
    assert pdf.status_code == 200
    assert pdf.content.startswith(b"%PDF")


def test_download_requires_login_and_unknown_report_is_404(client, users, login):
    scan_id = _new_scan(client, login)
    report = client.post(f"/api/scans/{scan_id}/report").json()
    missing = "00000000-0000-0000-0000-000000000000"
    assert client.get(f"/api/reports/{missing}/download").status_code == 404
    assert client.post("/api/scans/" + missing + "/report").status_code == 404
    client.cookies.clear()
    assert client.get(f"/api/reports/{report['id']}/download").status_code == 401
