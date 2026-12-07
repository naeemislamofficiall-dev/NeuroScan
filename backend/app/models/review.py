import uuid

from sqlalchemy import ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, IdMixin, TimestampMixin, enum_column
from app.models.enums import ReviewDecision


class Review(IdMixin, TimestampMixin, Base):
    """Doctor opinion. Separate from predictions so the AI result is never edited."""

    __tablename__ = "reviews"

    scan_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("scans.id"), index=True)
    doctor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    decision: Mapped[ReviewDecision] = mapped_column(enum_column(ReviewDecision))
    final_impression: Mapped[str] = mapped_column(Text)
    disagree_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
