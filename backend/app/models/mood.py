"""MongoDB document model helpers for moods collection."""

from datetime import datetime
from typing import Any

from bson import ObjectId

from app.utils.datetime_utils import ensure_utc, utc_now


def build_mood_document(
    *,
    user_id: ObjectId,
    mood: str,
    intensity: int,
    emotion_tags: list[str],
    notes: str | None,
    activities: list[str],
    sleep_quality: int | None,
    stress_level: int | None,
    recorded_at: datetime | None = None,
) -> dict[str, Any]:
    """Create a MongoDB document for the `moods` collection."""
    now = utc_now()
    return {
        "user_id": user_id,
        "mood": mood,
        "intensity": intensity,
        "emotion_tags": emotion_tags,
        "notes": notes,
        "activities": activities,
        "sleep_quality": sleep_quality,
        "stress_level": stress_level,
        "recorded_at": ensure_utc(recorded_at) if recorded_at else now,
        "created_at": now,
        "updated_at": now,
    }
