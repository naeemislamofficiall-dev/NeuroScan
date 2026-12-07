import uuid
from datetime import date, datetime

from pydantic import BaseModel, Field

from app.models.enums import Gender
from app.schemas.common import ApiModel

MAX_AGE = 130


class PatientBase(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    age: int = Field(ge=0, le=MAX_AGE)
    gender: Gender
    phone: str | None = Field(default=None, max_length=32)
    referring_doctor: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=2000)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(PatientBase):
    """Patient code is not editable, so it is not part of this schema."""


class PatientOut(ApiModel, PatientBase):
    id: uuid.UUID
    patient_code: str
    is_archived: bool
    last_scan_at: datetime | None = None
    total_scans: int = 0


class PatientListQuery(BaseModel):
    q: str | None = Field(default=None, min_length=2, description="Name, patient code or phone")
    gender: Gender | None = None
    date_from: date | None = None
    date_to: date | None = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)


class PatientDetail(PatientOut):
    """Patient plus scan history, newest first."""

    scans: list["ScanSummary"] = []


from app.schemas.scan import ScanSummary  # noqa: E402

PatientDetail.model_rebuild()
