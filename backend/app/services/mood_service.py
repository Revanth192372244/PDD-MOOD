"""Mood entry CRUD, filtering, searching, and daily summary service."""

import math
import re
from datetime import date
from typing import Any

from bson import ObjectId

from app.core.exceptions import ConflictError, NotFoundError
from app.models.mood import build_mood_document
from app.schemas.mood import MoodCreateRequest, MoodUpdateRequest, enrich_mood_response
from app.utils.datetime_utils import day_bounds_utc, ensure_utc, parse_date_bounds, utc_now
from app.utils.object_id import parse_object_id, serialize_document


def _serialize_mood(doc: dict[str, Any]) -> dict[str, Any]:
    return enrich_mood_response(serialize_document(doc))


async def create_mood(
    db: Any,
    user_id: ObjectId,
    payload: MoodCreateRequest,
) -> dict[str, Any]:
    recorded_at = ensure_utc(payload.recorded_at) if payload.recorded_at else utc_now()
    day_start, day_end = day_bounds_utc(recorded_at.date())

    existing_today_count = await db["moods"].count_documents(
        {
            "user_id": user_id,
            "recorded_at": {"$gte": day_start, "$lt": day_end},
        }
    )

    if existing_today_count > 0 and not payload.allow_multiple_today:
        raise ConflictError(
            "You already logged a mood for this day. Enable multiple daily entries or edit the existing entry.",
            code="DUPLICATE_DAILY_MOOD",
        )

    doc = build_mood_document(
        user_id=user_id,
        mood=payload.mood,
        intensity=payload.intensity,
        emotion_tags=payload.emotion_tags,
        notes=payload.notes,
        activities=payload.activities,
        sleep_quality=payload.sleep_quality,
        stress_level=payload.stress_level,
        recorded_at=recorded_at,
    )
    result = await db["moods"].insert_one(doc)
    doc["_id"] = result.inserted_id

    response = _serialize_mood(doc)
    response["duplicate_today_count"] = existing_today_count
    response["warning"] = (
        f"You now have {existing_today_count + 1} mood entries recorded for {recorded_at.date().isoformat()}."
        if existing_today_count > 0
        else None
    )
    return response


async def list_moods(
    db: Any,
    user_id: ObjectId,
    *,
    start_date: date | None = None,
    end_date: date | None = None,
    mood: str | None = None,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> dict[str, Any]:
    query: dict[str, Any] = {"user_id": user_id}

    start_dt, end_dt = parse_date_bounds(start_date, end_date)
    if start_dt or end_dt:
        date_filter: dict[str, Any] = {}
        if start_dt:
            date_filter["$gte"] = start_dt
        if end_dt:
            date_filter["$lt"] = end_dt
        query["recorded_at"] = date_filter

    if mood:
        query["mood"] = mood

    if search and search.strip():
        escaped = re.escape(search.strip())
        regex = {"$regex": escaped, "$options": "i"}
        query["$or"] = [
            {"notes": regex},
            {"mood": regex},
            {"emotion_tags": regex},
            {"activities": regex},
        ]

    total = await db["moods"].count_documents(query)
    skip = (page - 1) * page_size
    cursor = (
        db["moods"]
        .find(query)
        .sort("recorded_at", -1)
        .skip(skip)
        .limit(page_size)
    )
    docs = await cursor.to_list(length=page_size)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1

    return {
        "items": [_serialize_mood(doc) for doc in docs],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


async def get_mood_by_id(db: Any, user_id: ObjectId, mood_id: str) -> dict[str, Any]:
    oid = parse_object_id(mood_id, "mood_id")
    doc = await db["moods"].find_one({"_id": oid, "user_id": user_id})
    if doc is None:
        raise NotFoundError("Mood entry not found.", code="MOOD_NOT_FOUND")
    return _serialize_mood(doc)


async def update_mood(
    db: Any,
    user_id: ObjectId,
    mood_id: str,
    payload: MoodUpdateRequest,
) -> dict[str, Any]:
    oid = parse_object_id(mood_id, "mood_id")
    existing = await db["moods"].find_one({"_id": oid, "user_id": user_id})
    if existing is None:
        raise NotFoundError("Mood entry not found.", code="MOOD_NOT_FOUND")

    updates: dict[str, Any] = {}
    for field in (
        "mood",
        "intensity",
        "notes",
        "emotion_tags",
        "activities",
        "sleep_quality",
        "stress_level",
        "recorded_at",
    ):
        if field in payload.model_fields_set:
            value = getattr(payload, field)
            if field == "recorded_at" and value is not None:
                value = ensure_utc(value)
            updates[field] = value

    if updates:
        updates["updated_at"] = utc_now()
        await db["moods"].update_one({"_id": oid, "user_id": user_id}, {"$set": updates})
        existing = await db["moods"].find_one({"_id": oid, "user_id": user_id})

    return _serialize_mood(existing)


async def delete_mood(db: Any, user_id: ObjectId, mood_id: str) -> None:
    oid = parse_object_id(mood_id, "mood_id")
    result = await db["moods"].delete_one({"_id": oid, "user_id": user_id})
    if result.deleted_count == 0:
        raise NotFoundError("Mood entry not found.", code="MOOD_NOT_FOUND")
    # Detach deleted mood reference from any of the user's journal entries
    await db["journals"].update_many(
        {"user_id": user_id, "mood_id": oid},
        {"$set": {"mood_id": None, "updated_at": utc_now()}},
    )


async def get_today_summary(
    db: Any,
    user_id: ObjectId,
    *,
    target_date: date | None = None,
) -> dict[str, Any]:
    day = target_date or utc_now().date()
    day_start, day_end = day_bounds_utc(day)

    cursor = (
        db["moods"]
        .find({"user_id": user_id, "recorded_at": {"$gte": day_start, "$lt": day_end}})
        .sort("recorded_at", -1)
    )
    docs = await cursor.to_list(length=100)
    entries = [_serialize_mood(doc) for doc in docs]
    avg_intensity = (
        round(sum(entry["intensity"] for entry in entries) / len(entries), 1)
        if entries
        else None
    )

    return {
        "date": day.isoformat(),
        "count": len(entries),
        "latest_mood": entries[0] if entries else None,
        "entries": entries,
        "average_intensity": avg_intensity,
    }
