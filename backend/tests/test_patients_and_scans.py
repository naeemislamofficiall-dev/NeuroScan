import io
import re

from PIL import Image
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AuditLog, Prediction
from app.models.enums import Role

PATIENT = {"full_name": "Test Patient", "age": 45, "gender": "female", "phone": "01700000000"}


def _png(size: int = 160, color: int = 90) -> bytes:
    buffer = io.BytesIO()
    Image.new("L", (size, size), color).save(buffer, format="PNG")
    return buffer.getvalue()


def _login(client, make_user, login, role: Role):
    make_user(role)
    assert login(f"{role.value}@example.com").status_code == 200


def _create_patient(client, confirm: bool = True) -> dict:
    response = client.post("/api/patients", json=PATIENT, params={"confirm_duplicate": confirm})
    assert response.status_code == 201
    return response.json()


def test_duplicate_patient_needs_confirmation(client, make_user, login):
    _login(client, make_user, login, Role.ADMIN)
    _create_patient(client)
    assert client.post("/api/patients", json=PATIENT).status_code == 409
    again = client.post("/api/patients", json=PATIENT, params={"confirm_duplicate": True})
    assert again.status_code == 201


def _upload(client, patient_id: str, data: bytes | None = None, name: str = "scan.png"):
    return client.post(
        "/api/scans",
        data={"patient_id": patient_id, "scan_date": "2026-01-15"},
        files={"file": (name, data if data is not None else _png(), "image/png")},
    )


def test_patient_code_search_edit_archive(client, make_user, login, db: Session):
    _login(client, make_user, login, Role.ADMIN)
    first = _create_patient(client)
    second = _create_patient(client)
    assert re.fullmatch(r"NC-\d{4}-00001", first["patient_code"])
    assert second["patient_code"].endswith("00002")

    found = client.get("/api/patients", params={"q": "test pat"}).json()
    assert found["total"] == 2
    assert client.get("/api/patients", params={"q": "x"}).status_code == 422  # min 2 chars

    edited = client.put(f"/api/patients/{first['id']}", json={**PATIENT, "age": 46}).json()
    assert edited["age"] == 46 and edited["patient_code"] == first["patient_code"]

    assert client.post(f"/api/patients/{first['id']}/archive").status_code == 200
    assert client.get("/api/patients").json()["total"] == 1
    assert client.get(f"/api/patients/{first['id']}").status_code == 404
    actions = {row.action for row in db.scalars(select(AuditLog))}
    assert {"patient_create", "patient_edit", "patient_archive"} <= actions


def test_technician_cannot_archive_patient(client, make_user, login):
    _login(client, make_user, login, Role.TECHNICIAN)
    patient = _create_patient(client)
    assert client.post(f"/api/patients/{patient['id']}/archive").status_code == 403


def test_upload_runs_analysis_and_serves_files_only_with_login(client, make_user, login):
    _login(client, make_user, login, Role.TECHNICIAN)
    patient = _create_patient(client)
    response = _upload(client, patient["id"])
    assert response.status_code == 201
    scan = response.json()
    prediction = scan["latest_prediction"]
    assert scan["status"] == "pending_review"
    assert prediction["model_version"] == "mock-0.0.1"
    assert set(prediction["class_scores"]) == {"glioma", "meningioma", "pituitary", "no_tumor"}
    assert prediction["has_overlay"] is True

    image = client.get(f"/api/scans/{scan['id']}/image")
    overlay = client.get(f"/api/scans/{scan['id']}/overlay")
    assert image.status_code == 200 and image.content[:4] == b"\x89PNG"
    assert overlay.status_code == 200
    assert client.get(f"/api/scans/{scan['id']}/mask").status_code == 404

    detail = client.get(f"/api/patients/{patient['id']}").json()
    assert detail["total_scans"] == 1 and detail["scans"][0]["id"] == scan["id"]

    client.cookies.clear()
    for kind in ("image", "overlay", "mask"):
        assert client.get(f"/api/scans/{scan['id']}/{kind}").status_code == 401


def test_upload_rejects_bad_files(client, make_user, login):
    _login(client, make_user, login, Role.ADMIN)
    patient = _create_patient(client)
    assert _upload(client, patient["id"], b"not an image").status_code == 422
    assert _upload(client, patient["id"], _png(), name="scan.pdf").status_code == 422
    assert _upload(client, patient["id"], _png(size=64)).status_code == 422
    missing = _upload(client, "00000000-0000-0000-0000-000000000000")
    assert missing.status_code == 404


def test_only_radiologist_saves_review_and_ai_result_is_unchanged(client, make_user, login, db):
    _login(client, make_user, login, Role.TECHNICIAN)
    patient = _create_patient(client)
    scan = _upload(client, patient["id"]).json()
    before = db.scalars(select(Prediction)).one()
    score_before = before.score
    body = {"decision": "agree", "final_impression": "Consistent with the AI suggestion."}

    assert client.post(f"/api/scans/{scan['id']}/review", json=body).status_code == 403

    client.post("/api/auth/logout")
    client.cookies.clear()
    _login(client, make_user, login, Role.RADIOLOGIST)
    bad = {"decision": "disagree", "final_impression": "Different finding."}
    assert client.post(f"/api/scans/{scan['id']}/review", json=bad).status_code == 422
    saved = client.post(f"/api/scans/{scan['id']}/review", json=body)
    assert saved.status_code == 201
    assert saved.json()["status"] == "reviewed"
    assert saved.json()["review"]["doctor_name"] == "Test radiologist"

    db.expire_all()
    after = db.scalars(select(Prediction)).one()
    assert after.score == score_before and after.id == before.id


def test_reanalyze_is_admin_only_and_keeps_old_prediction(client, make_user, login, db):
    _login(client, make_user, login, Role.TECHNICIAN)
    patient = _create_patient(client)
    scan = _upload(client, patient["id"]).json()
    assert client.post(f"/api/scans/{scan['id']}/reanalyze").status_code == 403

    client.post("/api/auth/logout")
    client.cookies.clear()
    _login(client, make_user, login, Role.ADMIN)
    result = client.post(f"/api/scans/{scan['id']}/reanalyze")
    assert result.status_code == 200
    assert len(result.json()["previous_predictions"]) == 1
    assert db.query(Prediction).count() == 2


def test_dashboard_stats(client, make_user, login):
    _login(client, make_user, login, Role.ADMIN)
    patient = _create_patient(client)
    _upload(client, patient["id"])
    stats = client.get("/api/dashboard/stats").json()
    assert stats["total_patients"] == 1
    assert stats["todays_scans"] == 1
    assert stats["pending_review"] == 1
    assert len(stats["recent_scans"]) == 1


def test_logout_invalidates_old_token(client, make_user, login):
    _login(client, make_user, login, Role.TECHNICIAN)
    old_cookie = client.cookies.get("neuroscan_session")
    assert client.post("/api/auth/logout").status_code == 200
    client.cookies.set("neuroscan_session", old_cookie)
    assert client.get("/api/auth/me").status_code == 401
