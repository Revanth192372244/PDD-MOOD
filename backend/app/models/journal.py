"""MongoDB document model helpers for journals collection."""

from typing import Any

from bson import ObjectId

from app.utils.datetime_utils import utc_now


def build_journal_document(
    *,
    user_id: ObjectId,
    title: str,
    content: str,
    emotion_tags: list[str],
    mood_id: ObjectId | None = None,
) -> dict[str, Any]:
    """Create a MongoDB document for the `journals` collection."""
    now = utc_now()
    return {
        "user_id": user_id,
        "title": title.strip(),
        "content": content.strip(),
        "emotion_tags": emotion_tags,
        "mood_id": mood_id,
        "created_at": now,
        "updated_at": now,
    }
