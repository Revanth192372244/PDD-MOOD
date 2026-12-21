"""Mood analytics REST endpoints (derived strictly from user mood documents)."""

from datetime import date
from typing import Any

from bson import ObjectId
from fastapi import APIRouter, Depends, Query

from app.api.dependencies import get_current_user_id
from app.core.database import get_db
from app.schemas.analytics import (
    AnalyticsDistributionResponse,
    AnalyticsFullTrendsResponse,
    AnalyticsOverviewResponse,
    AnalyticsTrendResponse,
)
from app.services import analytics_service

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get(
    "/overview",
    response_model=AnalyticsOverviewResponse,
    summary="Get overall mood statistics for the selected date range",
)
async def get_overview(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await analytics_service.get_overview(
        db,
        user_id,
        start_date=start_date,
        end_date=end_date,
    )


@router.get(
    "/daily",
    response_model=AnalyticsTrendResponse,
    summary="Get daily mood trends",
)
async def get_daily(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await analytics_service.get_trends_by_granularity(
        db,
        user_id,
        "daily",
        start_date=start_date,
        end_date=end_date,
    )


@router.get(
    "/weekly",
    response_model=AnalyticsTrendResponse,
    summary="Get weekly mood trends",
)
async def get_weekly(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await analytics_service.get_trends_by_granularity(
        db,
        user_id,
        "weekly",
        start_date=start_date,
        end_date=end_date,
    )


@router.get(
    "/monthly",
    response_model=AnalyticsTrendResponse,
    summary="Get monthly mood trends",
)
async def get_monthly(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await analytics_service.get_trends_by_granularity(
        db,
        user_id,
        "monthly",
        start_date=start_date,
        end_date=end_date,
    )


@router.get(
    "/mood-distribution",
    response_model=AnalyticsDistributionResponse,
    summary="Get mood frequency distribution",
)
async def get_mood_distribution(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await analytics_service.get_distribution(
        db,
        user_id,
        start_date=start_date,
        end_date=end_date,
    )


@router.get(
    "/trends",
    response_model=AnalyticsFullTrendsResponse,
    summary="Get combined trends, emotion frequency, weekday patterns, and activity correlations",
)
async def get_trends(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await analytics_service.get_full_trends(
        db,
        user_id,
        start_date=start_date,
        end_date=end_date,
    )
