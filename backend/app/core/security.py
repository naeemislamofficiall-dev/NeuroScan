"""Password hashing (bcrypt) and session tokens (JWT)."""

from datetime import UTC, datetime, timedelta

import bcrypt
import jwt

from app.core.config import PASSWORD_MAX_BYTES, get_settings


def hash_password(password: str) -> str:
    raw = password.encode()[:PASSWORD_MAX_BYTES]
    return bcrypt.hashpw(raw, bcrypt.gensalt()).decode()


def verify_password(password: str, password_hash: str) -> bool:
    raw = password.encode()[:PASSWORD_MAX_BYTES]
    try:
        return bcrypt.checkpw(raw, password_hash.encode())
    except ValueError:
        return False


# Used to spend the same time on unknown emails, so timing does not reveal them.
DUMMY_HASH = hash_password("not-a-real-password")


def create_session_token(user_id: str) -> str:
    settings = get_settings()
    now = datetime.now(UTC)
    payload = {
        "sub": user_id,
        "iat": now,
        "exp": now + timedelta(minutes=settings.session_idle_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_session_token(token: str) -> str | None:
    """Return the user id, or None when the token is invalid or expired."""
    settings = get_settings()
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    except jwt.PyJWTError:
        return None
    subject = payload.get("sub")
    return subject if isinstance(subject, str) else None
