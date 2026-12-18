from fastapi import APIRouter

from app.core.permissions import AnyUser, DbSession
from app.schemas.dashboard import DashboardStats
from app.services import dashboard_service

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
def dashboard_stats(_: AnyUser, db: DbSession) -> DashboardStats:
    return dashboard_service.build_stats(db)
