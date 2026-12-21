"""Personal journal REST endpoints with strict ownership enforcement."""

from datetime import date
from typing import Any

from bson import ObjectId
from fastapi import APIRouter, Depends, Query, status

from app.api.dependencies import get_current_user_id
from app.core.database import get_db
from app.schemas.common import MessageResponse, PaginatedResponse
from app.schemas.journal import (
    JournalCreateRequest,
    JournalResponse,
    JournalUpdateRequest,
)
from app.services import journal_service

router = APIRouter(prefix="/journals", tags=["Journals"])


@router.post(
    "/",
    response_model=JournalResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a private journal entry",
)
async def create_journal(
    payload: JournalCreateRequest,
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await journal_service.create_journal(db, user_id, payload)


@router.get(
    "/",
    response_model=PaginatedResponse[JournalResponse],
    summary="List the authenticated user's journal entries",
)
async def list_journals(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    search: str | None = Query(default=None, max_length=120),
    emotion_tag: str | None = Query(default=None, max_length=40),
    mood_id: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await journal_service.list_journals(
        db,
        user_id,
        start_date=start_date,
        end_date=end_date,
        search=search,
        emotion_tag=emotion_tag,
        mood_id=mood_id,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/{journal_id}",
    response_model=JournalResponse,
    summary="Retrieve a private journal entry owned by the authenticated user",
)
async def get_journal(
    journal_id: str,
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await journal_service.get_journal_by_id(db, user_id, journal_id)


@router.put(
    "/{journal_id}",
    response_model=JournalResponse,
    summary="Update a private journal entry owned by the authenticated user",
)
async def update_journal(
    journal_id: str,
    payload: JournalUpdateRequest,
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await journal_service.update_journal(db, user_id, journal_id, payload)


@router.delete(
    "/{journal_id}",
    response_model=MessageResponse,
    summary="Delete a private journal entry owned by the authenticated user",
)
async def delete_journal(
    journal_id: str,
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> MessageResponse:
    await journal_service.delete_journal(db, user_id, journal_id)
    return MessageResponse(message="Journal entry deleted successfully.")
