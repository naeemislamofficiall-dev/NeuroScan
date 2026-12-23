from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response

from app.core.config import get_settings
from app.core.errors import ApiError
from app.core.permissions import DbSession, current_user_any_state, set_session_cookie
from app.core.rate_limit import check_login_rate
from app.core.security import hash_password, verify_password
from app.models import User
from app.models.enums import AuditAction
from app.schemas.auth import ChangePasswordRequest, LoginRequest
from app.schemas.common import MessageResponse
from app.schemas.user import UserOut
from app.services import audit_service
from app.services.auth_service import (
    AccountLockedError,
    InvalidCredentialsError,
    authenticate,
)

router = APIRouter(prefix="/auth", tags=["auth"])

INVALID_CREDENTIALS_MESSAGE = "Email or password is incorrect."


def _locked_message(minutes: int) -> str:
    return f"Too many failed attempts. Try again in {minutes} minutes."


@router.post("/login", response_model=UserOut)
def login(body: LoginRequest, request: Request, response: Response, db: DbSession) -> User:
    check_login_rate(audit_service.client_ip(request))
    try:
        user = authenticate(db, body.email, body.password)
    except InvalidCredentialsError as exc:
        audit_service.record(db, AuditAction.LOGIN_FAILED, request, user_id=exc.user_id)
        db.commit()
        raise ApiError(401, "invalid_credentials", INVALID_CREDENTIALS_MESSAGE) from exc
    except AccountLockedError as exc:
        audit_service.record(db, AuditAction.LOGIN_LOCKED, request, user_id=exc.user_id)
        db.commit()
        raise ApiError(423, "account_locked", _locked_message(exc.minutes_left)) from exc

    audit_service.record(db, AuditAction.LOGIN, request, user_id=user.id)
    db.commit()
    set_session_cookie(response, user)
    return user


@router.post("/logout", response_model=MessageResponse)
def logout(
    request: Request,
    response: Response,
    db: DbSession,
    user: Annotated[User, Depends(current_user_any_state)],
) -> MessageResponse:
    user.token_version += 1
    audit_service.record(db, AuditAction.LOGOUT, request, user_id=user.id)
    db.commit()
    response.delete_cookie(get_settings().cookie_name, path="/")
    return MessageResponse(message="Logged out.")


@router.get("/me", response_model=UserOut)
def me(user: Annotated[User, Depends(current_user_any_state)]) -> User:
    return user


@router.post("/change-password", response_model=MessageResponse)
def change_password(
    body: ChangePasswordRequest,
    request: Request,
    response: Response,
    db: DbSession,
    user: Annotated[User, Depends(current_user_any_state)],
) -> MessageResponse:
    if not verify_password(body.current_password, user.password_hash):
        raise ApiError(400, "wrong_current_password", "Current password is incorrect.")
    user.password_hash = hash_password(body.new_password)
    user.must_change_password = False
    user.token_version += 1
    audit_service.record(db, AuditAction.PASSWORD_CHANGE, request, user_id=user.id)
    db.commit()
    set_session_cookie(response, user)
    return MessageResponse(message="Password changed.")
