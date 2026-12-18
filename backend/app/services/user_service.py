import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import ApiError
from app.core.security import hash_password
from app.models import User
from app.models.enums import Role
from app.schemas.user import UserCreate, UserUpdate


def get_by_id(db: Session, user_id: str) -> User | None:
    try:
        parsed = uuid.UUID(user_id)
    except ValueError:
        return None
    return db.get(User, parsed)


def get_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email.lower()))


def list_users(db: Session, page: int, page_size: int) -> tuple[list[User], int]:
    total = db.scalar(select(func.count()).select_from(User)) or 0
    rows = db.scalars(
        select(User)
        .order_by(User.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return list(rows), total


def create_user(db: Session, body: UserCreate) -> User:
    """New users must change the temporary password at first login."""
    email = body.email.lower()
    if get_by_email(db, email):
        raise ApiError(409, "email_taken", "A user with this email already exists.")
    user = User(
        full_name=body.full_name.strip(),
        email=email,
        password_hash=hash_password(body.temporary_password),
        role=body.role,
        is_active=True,
        must_change_password=True,
    )
    db.add(user)
    db.flush()
    return user


def _guard_self(actor: User, target: User, body: UserUpdate) -> None:
    if actor.id != target.id:
        return
    if body.role is not None and body.role != target.role:
        raise ApiError(400, "cannot_change_self", "You cannot change your own role.")
    if body.is_active is False:
        raise ApiError(400, "cannot_deactivate_self", "You cannot deactivate your own account.")


def _guard_last_admin(db: Session, target: User, body: UserUpdate) -> None:
    if target.role != Role.ADMIN or not target.is_active:
        return
    demoted = body.role is not None and body.role != Role.ADMIN
    if not (demoted or body.is_active is False):
        return
    others = db.scalar(
        select(func.count())
        .select_from(User)
        .where(User.role == Role.ADMIN, User.is_active.is_(True), User.id != target.id)
    )
    if not others:
        raise ApiError(409, "last_admin", "At least one active admin is required.")


def update_user(db: Session, actor: User, target: User, body: UserUpdate) -> User:
    _guard_self(actor, target, body)
    _guard_last_admin(db, target, body)
    if body.role is not None:
        target.role = body.role
    if body.is_active is not None:
        target.is_active = body.is_active
    if body.temporary_password:
        target.password_hash = hash_password(body.temporary_password)
        target.token_version += 1
        target.must_change_password = True
        target.failed_attempts = 0
        target.locked_until = None
    db.flush()
    return target
