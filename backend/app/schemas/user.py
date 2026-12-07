import re
import uuid
from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.core.config import PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH
from app.models.enums import Role
from app.schemas.common import ApiModel


def validate_password_rules(value: str) -> str:
    """Min length, at least one letter and one digit (setup guide 4.9)."""
    if len(value) < PASSWORD_MIN_LENGTH:
        raise ValueError("password_too_short")
    if len(value.encode()) > PASSWORD_MAX_BYTES:
        raise ValueError("password_too_long")
    if not re.search(r"[A-Za-z]", value) or not re.search(r"\d", value):
        raise ValueError("password_needs_letter_and_number")
    return value


class UserOut(ApiModel):
    id: uuid.UUID
    full_name: str
    email: EmailStr
    role: Role
    is_active: bool
    must_change_password: bool
    last_login_at: datetime | None = None


class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    role: Role
    temporary_password: str

    _check_password = field_validator("temporary_password")(validate_password_rules)


class UserUpdate(BaseModel):
    """Edit role, activate/deactivate, or reset the password (temporary_password)."""

    role: Role | None = None
    is_active: bool | None = None
    temporary_password: str | None = None

    @field_validator("temporary_password")
    @classmethod
    def _check_password(cls, value: str | None) -> str | None:
        return None if value is None else validate_password_rules(value)
