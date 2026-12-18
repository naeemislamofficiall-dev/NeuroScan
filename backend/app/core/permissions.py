"""Authentication and role checks. The backend is the real security boundary."""

from collections.abc import Callable
from typing import Annotated

from fastapi import Depends, Request, Response
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.errors import ApiError
from app.core.security import create_session_token, decode_session_token
from app.models import User
from app.models.enums import Role
from app.services import user_service


def set_session_cookie(response: Response, user: User) -> None:
    settings = get_settings()
    response.set_cookie(
        settings.cookie_name,
        create_session_token(str(user.id), user.token_version),
        max_age=settings.session_idle_minutes * 60,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
    )


def _authenticate(request: Request, response: Response, db: Session) -> User:
    token = request.cookies.get(get_settings().cookie_name)
    claims = decode_session_token(token) if token else None
    user = user_service.get_by_id(db, claims[0]) if claims else None
    if user is None or not user.is_active or user.token_version != claims[1]:
        raise ApiError(401, "not_authenticated")
    # Sliding expiry: every request renews the cookie, so 30 idle minutes ends the session.
    set_session_cookie(response, user)
    return user


def current_user_any_state(
    request: Request, response: Response, db: Annotated[Session, Depends(get_db)]
) -> User:
    """Logged in, even if a password change is still pending."""
    return _authenticate(request, response, db)


def current_user(user: Annotated[User, Depends(current_user_any_state)]) -> User:
    if user.must_change_password:
        raise ApiError(403, "password_change_required", "Please change your password first.")
    return user


def require_roles(*roles: Role) -> Callable[[User], User]:
    def dependency(user: Annotated[User, Depends(current_user)]) -> User:
        if user.role not in roles:
            raise ApiError(403, "forbidden")
        return user

    dependency.allowed_roles = roles  # type: ignore[attr-defined]  # read by the API doc script
    return dependency


ALL_ROLES = (Role.ADMIN, Role.TECHNICIAN, Role.RADIOLOGIST)
AnyUser = Annotated[User, Depends(require_roles(*ALL_ROLES))]
AdminUser = Annotated[User, Depends(require_roles(Role.ADMIN))]
RadiologistUser = Annotated[User, Depends(require_roles(Role.RADIOLOGIST))]
DbSession = Annotated[Session, Depends(get_db)]
