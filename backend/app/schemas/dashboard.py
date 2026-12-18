from datetime import date

from app.schemas.common import ApiModel
from app.schemas.scan import ScanSummary


class VolumeDay(ApiModel):
    date: date
    total: int
    reviewed: int
    suspected: int


class DashboardStats(ApiModel):
    todays_scans: int
    pending_review: int
    tumor_suspected_today: int
    total_patients: int
    low_confidence_pending: int
    total_scans: int
    ai_flagged: int
    scans_trend: float | None = None
    pending_trend: float | None = None
    flagged_trend: float | None = None
    patients_trend: float | None = None
    recent_scans: list[ScanSummary]
    pending_review_scans: list[ScanSummary]
    weekly_volume: list[VolumeDay]
    weekly_classes: dict[str, int]
