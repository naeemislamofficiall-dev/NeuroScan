import uuid
from typing import Any

from sqlalchemy import Boolean, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, IdMixin, JsonType, TimestampMixin, enum_column
from app.models.enums import Detection, PredictedClass


class Prediction(IdMixin, TimestampMixin, Base):
    """One model run. Re-analyze adds a row, old rows are kept (is_latest = false)."""

    __tablename__ = "predictions"

    scan_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("scans.id"), index=True)
    model_version: Mapped[str] = mapped_column(String(64))
    detection: Mapped[Detection] = mapped_column(enum_column(Detection))
    predicted_class: Mapped[PredictedClass] = mapped_column(enum_column(PredictedClass))
    score: Mapped[float] = mapped_column(Float)
    probabilities: Mapped[dict[str, Any]] = mapped_column(JsonType)
    overlay_path: Mapped[str | None] = mapped_column(String(255), nullable=True)
    inference_ms: Mapped[int] = mapped_column(Integer)
    is_latest: Mapped[bool] = mapped_column(Boolean, default=True)
    # Not in the guide's column list: the inference interface returns an uncertainty flag
    # and the threshold can change between releases, so the flag is stored with the result.
    is_low_confidence: Mapped[bool] = mapped_column(Boolean, default=False)
    # Not in the guide's column list: needed by GET /scans/{id}/mask if segmentation is approved.
    mask_path: Mapped[str | None] = mapped_column(String(255), nullable=True)
