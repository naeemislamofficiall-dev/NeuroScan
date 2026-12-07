import uuid
from datetime import date

from sqlalchemy import Date, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, IdMixin, TimestampMixin, enum_column
from app.models.enums import MriSequence, ScanPlane, ScanStatus


class Scan(IdMixin, TimestampMixin, Base):
    __tablename__ = "scans"

    patient_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("patients.id"), index=True)
    uploaded_by: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    # Relative path under STORAGE_DIR, always a random UUID name.
    file_path: Mapped[str] = mapped_column(String(255))
    file_hash: Mapped[str] = mapped_column(String(64), index=True)
    file_type: Mapped[str] = mapped_column(String(16))
    scan_date: Mapped[date] = mapped_column(Date)
    mri_sequence: Mapped[MriSequence] = mapped_column(enum_column(MriSequence))
    plane: Mapped[ScanPlane] = mapped_column(enum_column(ScanPlane))
    status: Mapped[ScanStatus] = mapped_column(enum_column(ScanStatus), index=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
