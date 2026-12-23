import uuid
from datetime import date, datetime

from pydantic import BaseModel, Field

from app.models.enums import (
    Detection,
    MriSequence,
    PredictedClass,
    ReviewDecision,
    ScanPlane,
    ScanStatus,
)
from app.schemas.common import ApiModel


class PredictionOut(ApiModel):
    id: uuid.UUID
    model_version: str
    detection: Detection
    predicted_class: PredictedClass
    # Model score, not a calibrated probability.
    score: float = Field(ge=0, le=1)
    class_scores: dict[PredictedClass, float]
    is_low_confidence: bool
    has_overlay: bool
    has_mask: bool
    inference_ms: int
    is_latest: bool
    created_at: datetime
    is_low_confidence: bool = False


class ReviewOut(ApiModel):
    id: uuid.UUID
    doctor_id: uuid.UUID
    doctor_name: str
    decision: ReviewDecision
    final_impression: str
    disagree_reason: str | None = None
    created_at: datetime


class ScanSummary(ApiModel):
    id: uuid.UUID
    patient_id: uuid.UUID
    patient_code: str
    patient_name: str
    scan_date: date
    mri_sequence: MriSequence
    plane: ScanPlane
    status: ScanStatus
    detection: Detection | None = None
    predicted_class: PredictedClass | None = None
    score: float | None = None
    created_at: datetime
    patient_age: int | None = None
    patient_gender: str | None = None
    is_high_priority: bool = False


class ScanDetail(ScanSummary):
    patient_age: int
    patient_gender: str
    error_message: str | None = None
    latest_prediction: PredictionOut | None = None
    previous_predictions: list[PredictionOut] = []
    review: ReviewOut | None = None
    low_confidence_banner: bool = False
    patient_age: int
    patient_gender: str


class ScanCreateForm(BaseModel):
    """Fields sent as multipart form data alongside the image file."""

    patient_id: uuid.UUID
    scan_date: date
    mri_sequence: MriSequence = MriSequence.UNKNOWN
    plane: ScanPlane = ScanPlane.UNKNOWN
    # Set when the user chose to continue after a duplicate or not-an-MRI warning.
    acknowledge_warnings: bool = False
