from fastapi import APIRouter

from app.core.errors import not_implemented
from app.core.permissions import AnyUser
from app.schemas.dashboard import DashboardStats

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
def dashboard_stats(_: AnyUser) -> DashboardStats:
    raise not_implemented()
