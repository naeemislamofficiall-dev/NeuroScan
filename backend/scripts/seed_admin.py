"""Create the first admin from environment variables. Safe to run more than once.

Usage: python -m scripts.seed_admin
"""

import sys

from app.core.config import get_settings
from app.core.database import get_session_factory
from app.core.security import hash_password
from app.models import User
from app.models.enums import Role
from app.schemas.user import validate_password_rules
from app.services import user_service


def main() -> int:
    settings = get_settings()
    try:
        validate_password_rules(settings.seed_admin_password)
    except ValueError:
        sys.stderr.write(
            "SEED_ADMIN_PASSWORD must have at least 10 characters, a letter and a number.\n"
        )
        return 1

    with get_session_factory()() as db:
        email = settings.seed_admin_email.lower()
        if user_service.get_by_email(db, email):
            sys.stdout.write("Admin already exists. Nothing to do.\n")
            return 0
        db.add(
            User(
                full_name=settings.seed_admin_name,
                email=email,
                password_hash=hash_password(settings.seed_admin_password),
                role=Role.ADMIN,
                is_active=True,
                must_change_password=settings.seed_admin_must_change_password,
            )
        )
        db.commit()
    sys.stdout.write("Admin created.\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
