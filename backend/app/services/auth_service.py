"""Login with lockout. Wrong email and wrong password look identical to the caller."""

import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import DUMMY_HASH, verify_password
from app.models import User
from app.services import user_service

SECONDS_PER_MINUTE = 60


class InvalidCredentialsError(Exception):
    def __init__(self, user_id: uuid.UUID | None = None) -> None:
        super().__init__("invalid credentials")
        self.user_id = user_id


class AccountLockedError(Exception):
    def __init__(self, minutes_left: int, user_id: uuid.UUID | None = None) -> None:
        super().__init__("account locked")
        self.minutes_left = minutes_left
        self.user_id = user_id


def _aware(value: datetime) -> datetime:
    # SQLite returns naive datetimes; PostgreSQL returns aware ones.
    return value if value.tzinfo else value.replace(tzinfo=UTC)


def _minutes_left(locked_until: datetime, now: datetime) -> int:
    seconds = (_aware(locked_until) - now).total_seconds()
    return max(1, int(-(-seconds // SECONDS_PER_MINUTE)))


def _register_failure(db: Session, user: User, now: datetime) -> bool:
    """Count a failed attempt. Returns True when this attempt locks the account."""
    settings = get_settings()
    user.failed_attempts += 1
    locked = user.failed_attempts >= settings.login_max_attempts
    if locked:
        user.locked_until = now + timedelta(minutes=settings.login_lock_minutes)
        user.failed_attempts = 0
    db.commit()
    return locked


def authenticate(db: Session, email: str, password: str) -> User:
    """Return the user, or raise on bad credentials or an active lock."""
    now = datetime.now(UTC)
    user = user_service.get_by_email(db, email)
    if user is None:
        verify_password(password, DUMMY_HASH)
        raise InvalidCredentialsError

    if user.locked_until and _aware(user.locked_until) > now:
        raise AccountLockedError(_minutes_left(user.locked_until, now), user.id)

    if not user.is_active or not verify_password(password, user.password_hash):
        just_locked = _register_failure(db, user, now)
        if just_locked:
            raise AccountLockedError(get_settings().login_lock_minutes, user.id)
        raise InvalidCredentialsError(user.id)

    user.failed_attempts = 0
    user.locked_until = None
    user.last_login_at = now
    db.commit()
    return user
