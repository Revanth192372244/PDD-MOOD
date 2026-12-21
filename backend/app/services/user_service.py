"""User profile, preferences, password update, export, and account deletion service."""

from typing import Any

from bson import ObjectId

from app.core.exceptions import NotFoundError, UnauthorizedError
from app.core.security import hash_password, verify_password
from app.models.user import DEFAULT_USER_PREFERENCES
from app.schemas.mood import enrich_mood_response
from app.schemas.user import UserProfileUpdate
from app.utils.datetime_utils import utc_now
from app.utils.object_id import serialize_document


def _sanitize_user(doc: dict[str, Any]) -> dict[str, Any]:
    safe = {k: v for k, v in doc.items() if k != "hashed_password"}
    safe["preferences"] = {**DEFAULT_USER_PREFERENCES, **(safe.get("preferences") or {})}
    return serialize_document(safe)


async def get_user_profile(db: Any, user_id: ObjectId) -> dict[str, Any]:
    user_doc = await db["users"].find_one({"_id": user_id})
    if user_doc is None:
        raise NotFoundError("User profile not found.", code="USER_NOT_FOUND")
    return _sanitize_user(user_doc)


async def update_user_profile(
    db: Any,
    user_id: ObjectId,
    payload: UserProfileUpdate,
) -> dict[str, Any]:
    user_doc = await db["users"].find_one({"_id": user_id})
    if user_doc is None:
        raise NotFoundError("User profile not found.", code="USER_NOT_FOUND")

    updates: dict[str, Any] = {}
    if payload.name is not None:
        updates["name"] = payload.name
    if "profile_image" in payload.model_fields_set:
        updates["profile_image"] = payload.profile_image
    if payload.preferences is not None:
        current_prefs = {**DEFAULT_USER_PREFERENCES, **(user_doc.get("preferences") or {})}
        pref_updates = payload.preferences.model_dump(exclude_none=True)
        updates["preferences"] = {**current_prefs, **pref_updates}

    if updates:
        updates["updated_at"] = utc_now()
        await db["users"].update_one({"_id": user_id}, {"$set": updates})
        user_doc = await db["users"].find_one({"_id": user_id})

    return _sanitize_user(user_doc)


async def change_user_password(
    db: Any,
    user_id: ObjectId,
    *,
    current_password: str,
    new_password: str,
) -> None:
    user_doc = await db["users"].find_one({"_id": user_id})
    if user_doc is None:
        raise NotFoundError("User not found.", code="USER_NOT_FOUND")

    if not verify_password(current_password, user_doc.get("hashed_password", "")):
        raise UnauthorizedError("Current password is incorrect.", code="INVALID_PASSWORD")

    now = utc_now()
    await db["users"].update_one(
        {"_id": user_id},
        {"$set": {"hashed_password": hash_password(new_password), "updated_at": now}},
    )
    # Revoke active refresh tokens after password change
    await db["refresh_tokens"].update_many(
        {"user_id": user_id, "revoked_at": None},
        {"$set": {"revoked_at": now}},
    )


async def delete_user_account(
    db: Any,
    user_id: ObjectId,
    *,
    password: str,
) -> None:
    user_doc = await db["users"].find_one({"_id": user_id})
    if user_doc is None:
        raise NotFoundError("User not found.", code="USER_NOT_FOUND")

    if not verify_password(password, user_doc.get("hashed_password", "")):
        raise UnauthorizedError("Password confirmation failed.", code="INVALID_PASSWORD")

    await db["moods"].delete_many({"user_id": user_id})
    await db["journals"].delete_many({"user_id": user_id})
    await db["refresh_tokens"].delete_many({"user_id": user_id})
    await db["password_reset_tokens"].delete_many({"user_id": user_id})
    await db["users"].delete_one({"_id": user_id})


async def export_user_data(db: Any, user_id: ObjectId) -> dict[str, Any]:
    """Export all personal data belonging strictly to the authenticated user."""
    user_doc = await db["users"].find_one({"_id": user_id})
    if user_doc is None:
        raise NotFoundError("User not found.", code="USER_NOT_FOUND")

    moods_cursor = db["moods"].find({"user_id": user_id}).sort("recorded_at", -1)
    mood_docs = await moods_cursor.to_list(length=None)

    journals_cursor = db["journals"].find({"user_id": user_id}).sort("created_at", -1)
    journal_docs = await journals_cursor.to_list(length=None)

    return {
        "exported_at": utc_now().isoformat(),
        "user": _sanitize_user(user_doc),
        "mood_count": len(mood_docs),
        "journal_count": len(journal_docs),
        "moods": [enrich_mood_response(serialize_document(m)) for m in mood_docs],
        "journals": [serialize_document(j) for j in journal_docs],
    }
