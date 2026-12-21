"""MongoDB document model helpers for users collection."""

from typing import Any

from app.utils.datetime_utils import utc_now

DEFAULT_USER_PREFERENCES: dict[str, Any] = {
    "daily_reminder_enabled": True,
    "daily_reminder_time": "20:00",
    "weekly_summary_email": True,
    "wellness_insights_enabled": True,
    "private_journal_lock": False,
    "share_anonymous_analytics": False,
    "theme": "light",
    "timezone": "UTC",
}


def build_user_document(
    *,
    name: str,
    email: str,
    hashed_password: str,
    profile_image: str | None = None,
    preferences: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Create a MongoDB document for the `users` collection."""
    now = utc_now()
    merged_preferences = {**DEFAULT_USER_PREFERENCES, **(preferences or {})}
    return {
        "name": name.strip(),
        "email": email.strip().lower(),
        "hashed_password": hashed_password,
        "profile_image": profile_image,
        "preferences": merged_preferences,
        "created_at": now,
        "updated_at": now,
    }
