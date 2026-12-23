"""The 30 minute inactivity rule."""

from datetime import UTC, datetime, timedelta

import jwt

from app.core.config import get_settings
from app.models.enums import Role

IDLE_MINUTES = 30


def _token(user_id: str, issued_minutes_ago: int) -> str:
    settings = get_settings()
    issued = datetime.now(UTC) - timedelta(minutes=issued_minutes_ago)
    payload = {
        "sub": user_id,
        "iat": issued,
        "exp": issued + timedelta(minutes=IDLE_MINUTES),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def test_session_older_than_idle_limit_is_rejected(client, make_user):
    user = make_user(Role.TECHNICIAN)
    client.cookies.set(get_settings().cookie_name, _token(str(user.id), IDLE_MINUTES + 1))
    response = client.get("/api/auth/me")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


def test_session_just_inside_limit_still_works(client, make_user):
    user = make_user(Role.TECHNICIAN)
    client.cookies.set(get_settings().cookie_name, _token(str(user.id), IDLE_MINUTES - 1))
    assert client.get("/api/auth/me").status_code == 200


def test_activity_renews_the_cookie(client, make_user, login):
    user = make_user(Role.TECHNICIAN)
    login(user.email)
    response = client.get("/api/auth/me")
    assert get_settings().cookie_name in response.headers.get("set-cookie", "")
