import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.common import ApiModel


class AuditLogOut(ApiModel):
    id: uuid.UUID
    created_at: datetime
    user_id: uuid.UUID | None
    user_name: str | None
    action: str
    target_type: str | None
    target_id: str | None
    ip_address: str | None


class AuditListQuery(BaseModel):
    user_id: uuid.UUID | None = None
    action: str | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=50, ge=1, le=200)
    format: str = Field(default="json", pattern="^(json|csv)$")
