from app.schemas.common import ApiModel
from app.schemas.scan import ScanSummary


class DashboardStats(ApiModel):
    todays_scans: int
    pending_review: int
    tumor_suspected_today: int
    total_patients: int
    recent_scans: list[ScanSummary]
    pending_review_scans: list[ScanSummary]
