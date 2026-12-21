"""Daily mood tracking REST endpoints."""

from datetime import date
from typing import Any

from bson import ObjectId
from fastapi import APIRouter, Depends, Query, status

from app.api.dependencies import get_current_user_id
from app.core.database import get_db
from app.schemas.common import MessageResponse, PaginatedResponse
from app.schemas.mood import (
    MoodCreateRequest,
    MoodCreateResponse,
    MoodResponse,
    MoodType,
    MoodUpdateRequest,
    TodayMoodSummary,
)
from app.services import mood_service

router = APIRouter(prefix="/moods", tags=["Moods"])


@router.post(
    "/",
    response_model=MoodCreateResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Record a new mood entry",
)
async def create_mood(
    payload: MoodCreateRequest,
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await mood_service.create_mood(db, user_id, payload)


@router.get(
    "/",
    response_model=PaginatedResponse[MoodResponse],
    summary="List mood entries with optional date, mood, and search filters",
)
async def list_moods(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    mood: MoodType | None = Query(default=None),
    search: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await mood_service.list_moods(
        db,
        user_id,
        start_date=start_date,
        end_date=end_date,
        mood=mood,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/today",
    response_model=TodayMoodSummary,
    summary="Get today's mood summary and entries",
)
async def get_today_moods(
    target_date: date | None = Query(default=None),
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await mood_service.get_today_summary(db, user_id, target_date=target_date)


@router.get(
    "/history",
    response_model=PaginatedResponse[MoodResponse],
    summary="Retrieve searchable mood history with pagination",
)
async def get_mood_history(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    mood: MoodType | None = Query(default=None),
    search: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await mood_service.list_moods(
        db,
        user_id,
        start_date=start_date,
        end_date=end_date,
        mood=mood,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/{mood_id}",
    response_model=MoodResponse,
    summary="Retrieve a single mood entry owned by the authenticated user",
)
async def get_mood(
    mood_id: str,
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await mood_service.get_mood_by_id(db, user_id, mood_id)


@router.put(
    "/{mood_id}",
    response_model=MoodResponse,
    summary="Update a mood entry owned by the authenticated user",
)
async def update_mood(
    mood_id: str,
    payload: MoodUpdateRequest,
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await mood_service.update_mood(db, user_id, mood_id, payload)


@router.delete(
    "/{mood_id}",
    response_model=MessageResponse,
    summary="Delete a mood entry owned by the authenticated user",
)
async def delete_mood(
    mood_id: str,
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> MessageResponse:
    await mood_service.delete_mood(db, user_id, mood_id)
    return MessageResponse(message="Mood entry deleted successfully.")
