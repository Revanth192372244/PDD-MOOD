"""Personal journal CRUD service with strict owner isolation and mood linking."""

import math
import re
from datetime import date
from typing import Any

from bson import ObjectId

from app.core.exceptions import BadRequestError, NotFoundError
from app.models.journal import build_journal_document
from app.schemas.journal import JournalCreateRequest, JournalUpdateRequest
from app.utils.constants import MOOD_LABELS
from app.utils.datetime_utils import parse_date_bounds, utc_now
from app.utils.object_id import parse_object_id, serialize_document


async def _verify_user_mood(db: Any, user_id: ObjectId, mood_id: str | None) -> ObjectId | None:
    if mood_id is None or mood_id.strip() == "":
        return None
    oid = parse_object_id(mood_id, "mood_id")
    mood_doc = await db["moods"].find_one({"_id": oid, "user_id": user_id})
    if mood_doc is None:
        raise BadRequestError(
            "Linked mood entry was not found in your account.",
            code="INVALID_LINKED_MOOD",
        )
    return oid


async def _attach_linked_moods(
    db: Any,
    user_id: ObjectId,
    serialized_journals: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    mood_ids = {
        parse_object_id(item["mood_id"], "mood_id")
        for item in serialized_journals
        if item.get("mood_id") and ObjectId.is_valid(item["mood_id"])
    }
    if not mood_ids:
        for item in serialized_journals:
            item["linked_mood"] = None
        return serialized_journals

    mood_docs = await db["moods"].find(
        {"_id": {"$in": list(mood_ids)}, "user_id": user_id}
    ).to_list(length=len(mood_ids))
    mood_map = {
        str(m["_id"]): {
            "id": str(m["_id"]),
            "mood": m["mood"],
            "mood_label": MOOD_LABELS.get(m["mood"], m["mood"]),
            "intensity": m["intensity"],
            "recorded_at": serialize_document(m)["recorded_at"],
        }
        for m in mood_docs
    }

    for item in serialized_journals:
        item["linked_mood"] = mood_map.get(item.get("mood_id"))
    return serialized_journals


async def create_journal(
    db: Any,
    user_id: ObjectId,
    payload: JournalCreateRequest,
) -> dict[str, Any]:
    linked_oid = await _verify_user_mood(db, user_id, payload.mood_id)
    doc = build_journal_document(
        user_id=user_id,
        title=payload.title,
        content=payload.content,
        emotion_tags=payload.emotion_tags,
        mood_id=linked_oid,
    )
    result = await db["journals"].insert_one(doc)
    doc["_id"] = result.inserted_id
    serialized = serialize_document(doc)
    enriched = await _attach_linked_moods(db, user_id, [serialized])
    return enriched[0]


async def list_journals(
    db: Any,
    user_id: ObjectId,
    *,
    start_date: date | None = None,
    end_date: date | None = None,
    search: str | None = None,
    emotion_tag: str | None = None,
    mood_id: str | None = None,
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
        query["created_at"] = date_filter

    if emotion_tag and emotion_tag.strip():
        query["emotion_tags"] = {"$regex": f"^{re.escape(emotion_tag.strip())}$", "$options": "i"}

    if mood_id:
        query["mood_id"] = parse_object_id(mood_id, "mood_id")

    if search and search.strip():
        regex = {"$regex": re.escape(search.strip()), "$options": "i"}
        query["$or"] = [
            {"title": regex},
            {"content": regex},
            {"emotion_tags": regex},
        ]

    total = await db["journals"].count_documents(query)
    skip = (page - 1) * page_size
    docs = (
        await db["journals"]
        .find(query)
        .sort("created_at", -1)
        .skip(skip)
        .limit(page_size)
        .to_list(length=page_size)
    )
    serialized = [serialize_document(doc) for doc in docs]
    enriched = await _attach_linked_moods(db, user_id, serialized)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


async def get_journal_by_id(
    db: Any,
    user_id: ObjectId,
    journal_id: str,
) -> dict[str, Any]:
    oid = parse_object_id(journal_id, "journal_id")
    doc = await db["journals"].find_one({"_id": oid, "user_id": user_id})
    if doc is None:
        raise NotFoundError("Journal entry not found.", code="JOURNAL_NOT_FOUND")
    serialized = serialize_document(doc)
    enriched = await _attach_linked_moods(db, user_id, [serialized])
    return enriched[0]


async def update_journal(
    db: Any,
    user_id: ObjectId,
    journal_id: str,
    payload: JournalUpdateRequest,
) -> dict[str, Any]:
    oid = parse_object_id(journal_id, "journal_id")
    existing = await db["journals"].find_one({"_id": oid, "user_id": user_id})
    if existing is None:
        raise NotFoundError("Journal entry not found.", code="JOURNAL_NOT_FOUND")

    updates: dict[str, Any] = {}
    if "title" in payload.model_fields_set and payload.title is not None:
        updates["title"] = payload.title
    if "content" in payload.model_fields_set and payload.content is not None:
        updates["content"] = payload.content
    if "emotion_tags" in payload.model_fields_set and payload.emotion_tags is not None:
        updates["emotion_tags"] = payload.emotion_tags
    if "mood_id" in payload.model_fields_set:
        updates["mood_id"] = await _verify_user_mood(db, user_id, payload.mood_id)

    if updates:
        updates["updated_at"] = utc_now()
        await db["journals"].update_one({"_id": oid, "user_id": user_id}, {"$set": updates})
        existing = await db["journals"].find_one({"_id": oid, "user_id": user_id})

    serialized = serialize_document(existing)
    enriched = await _attach_linked_moods(db, user_id, [serialized])
    return enriched[0]


async def delete_journal(db: Any, user_id: ObjectId, journal_id: str) -> None:
    oid = parse_object_id(journal_id, "journal_id")
    result = await db["journals"].delete_one({"_id": oid, "user_id": user_id})
    if result.deleted_count == 0:
        raise NotFoundError("Journal entry not found.", code="JOURNAL_NOT_FOUND")
