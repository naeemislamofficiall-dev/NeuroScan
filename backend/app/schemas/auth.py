from pydantic import BaseModel, EmailStr, Field, field_validator

from app.schemas.user import validate_password_rules


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=256)
    new_password: str

    _check_password = field_validator("new_password")(validate_password_rules)
