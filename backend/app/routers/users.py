import uuid

from fastapi import APIRouter

from app.core.errors import not_implemented
from app.core.permissions import AdminUser
from app.schemas.user import UserCreate, UserOut, UserUpdate

router = APIRouter(prefix="/admin/users", tags=["admin"])


@router.get("", response_model=list[UserOut])
def list_users(_: AdminUser) -> list[UserOut]:
    raise not_implemented()


@router.post("", response_model=UserOut, status_code=201)
def create_user(_: AdminUser, body: UserCreate) -> UserOut:
    """TODO: unique email, must_change_password = True, audit USER_CREATE."""
    raise not_implemented()


@router.put("/{user_id}", response_model=UserOut)
def update_user(_: AdminUser, user_id: uuid.UUID, body: UserUpdate) -> UserOut:
    """TODO: no self role change or deactivate, keep the last admin, audit USER_CHANGE."""
    raise not_implemented()
