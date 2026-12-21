"""Dashboard REST endpoints powering the personalized user home screen."""

from typing import Any

from bson import ObjectId
from fastapi import APIRouter, Depends, Query

from app.api.dependencies import get_current_user_id
from app.core.database import get_db
from app.schemas.analytics import DashboardInsightsResponse, DashboardSummaryResponse
from app.schemas.journal import JournalResponse
from app.schemas.mood import MoodResponse
from app.services import dashboard_service

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get(
    "/summary",
    response_model=DashboardSummaryResponse,
    summary="Get personalized dashboard summary metrics and charts",
)
async def get_summary(
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await dashboard_service.get_dashboard_summary(db, user_id)


@router.get(
    "/recent-moods",
    response_model=list[MoodResponse],
    summary="Get recent mood entries for the authenticated user",
)
async def get_recent_moods(
    limit: int = Query(default=5, ge=1, le=20),
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> list[dict[str, Any]]:
    return await dashboard_service.get_recent_moods(db, user_id, limit=limit)


@router.get(
    "/recent-journals",
    response_model=list[JournalResponse],
    summary="Get recent private journal entries for the authenticated user",
)
async def get_recent_journals(
    limit: int = Query(default=4, ge=1, le=20),
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> list[dict[str, Any]]:
    return await dashboard_service.get_recent_journals(db, user_id, limit=limit)


@router.get(
    "/insights",
    response_model=DashboardInsightsResponse,
    summary="Get personalized wellness insights derived from recorded mood history",
)
async def get_insights(
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await dashboard_service.get_wellness_insights(db, user_id)
