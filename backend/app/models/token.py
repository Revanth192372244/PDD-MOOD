"""MongoDB document model helpers for refresh_tokens and password_reset_tokens."""

from datetime import datetime
from typing import Any

from bson import ObjectId

from app.utils.datetime_utils import ensure_utc, utc_now


def build_refresh_token_document(
    *,
    user_id: ObjectId,
    token_hash: str,
    expires_at: datetime,
    client_type: str = "web",
) -> dict[str, Any]:
    """Create a MongoDB document for the `refresh_tokens` collection."""
    return {
        "user_id": user_id,
        "token_hash": token_hash,
        "client_type": client_type,
        "expires_at": ensure_utc(expires_at),
        "revoked_at": None,
        "created_at": utc_now(),
    }


def build_password_reset_token_document(
    *,
    user_id: ObjectId,
    token_hash: str,
    expires_at: datetime,
) -> dict[str, Any]:
    """Create a MongoDB document for the `password_reset_tokens` collection."""
    return {
        "user_id": user_id,
        "token_hash": token_hash,
        "expires_at": ensure_utc(expires_at),
        "used_at": None,
        "created_at": utc_now(),
    }
