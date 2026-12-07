import uuid
from datetime import date, datetime

from pydantic import BaseModel, Field

from app.schemas.common import ApiModel


class ReportOut(ApiModel):
    id: uuid.UUID
    scan_id: uuid.UUID
    patient_code: str
    patient_name: str
    scan_date: date
    generated_by_name: str
    generated_at: datetime
    is_reviewed: bool
    version: int


class ReportListQuery(BaseModel):
    patient_id: uuid.UUID | None = None
    date_from: date | None = None
    date_to: date | None = None
    reviewed: bool | None = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)
