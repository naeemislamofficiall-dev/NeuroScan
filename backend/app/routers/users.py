import uuid
from typing import Annotated

from fastapi import APIRouter, Query, Request

from app.core.errors import ApiError
from app.core.permissions import AdminUser, DbSession
from app.models import User
from app.models.enums import AuditAction
from app.schemas.common import Page
from app.schemas.user import UserCreate, UserOut, UserUpdate
from app.services import audit_service, user_service

router = APIRouter(prefix="/admin/users", tags=["admin"])


@router.get("", response_model=Page[UserOut])
def list_users(
    _: AdminUser,
    db: DbSession,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=200)] = 100,
) -> Page[UserOut]:
    users, total = user_service.list_users(db, page, page_size)
    items = [UserOut.model_validate(user) for user in users]
    return Page[UserOut](items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=UserOut, status_code=201)
def create_user(admin: AdminUser, db: DbSession, request: Request, body: UserCreate) -> UserOut:
    user = user_service.create_user(db, body)
    audit_service.record(db, AuditAction.USER_CREATE, request, admin.id, "user", str(user.id))
    db.commit()
    return UserOut.model_validate(user)


@router.put("/{user_id}", response_model=UserOut)
def update_user(
    admin: AdminUser, db: DbSession, request: Request, user_id: uuid.UUID, body: UserUpdate
) -> UserOut:
    target = db.get(User, user_id)
    if target is None:
        raise ApiError(404, "user_not_found", "User not found.")
    user_service.update_user(db, admin, target, body)
    audit_service.record(db, AuditAction.USER_CHANGE, request, admin.id, "user", str(target.id))
    db.commit()
    return UserOut.model_validate(target)
