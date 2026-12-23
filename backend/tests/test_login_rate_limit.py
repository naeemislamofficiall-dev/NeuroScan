from app.core.config import get_settings
from app.models.enums import Role


def test_login_is_throttled_per_ip(client, make_user, monkeypatch):
    monkeypatch.setenv("LOGIN_IP_MAX_ATTEMPTS", "3")
    get_settings.cache_clear()
    make_user(Role.ADMIN)
    payload = {"email": "nobody@example.com", "password": "WrongPass12345"}
    for _ in range(3):
        assert client.post("/api/auth/login", json=payload).status_code == 401
    blocked = client.post("/api/auth/login", json=payload)
    assert blocked.status_code == 429
    assert blocked.json()["error"]["code"] == "too_many_requests"
