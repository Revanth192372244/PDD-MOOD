"""Authentication service: registration, login, token rotation, logout, password reset."""

from typing import Any

from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from app.core.config import get_settings
from app.core.exceptions import (
    BadRequestError,
    ConflictError,
    UnauthorizedError,
)
from app.core.security import (
    create_access_token,
    create_password_reset_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_token,
    password_needs_rehash,
    verify_password,
)
from app.models.token import (
    build_password_reset_token_document,
    build_refresh_token_document,
)
from app.models.user import build_user_document
from app.schemas.auth import ForgotPasswordResponse
from app.utils.datetime_utils import ensure_utc, utc_now
from app.utils.object_id import parse_object_id, serialize_document


def _sanitize_user(user_doc: dict[str, Any]) -> dict[str, Any]:
    """Remove sensitive fields (hashed_password) before returning user data."""
    safe = {k: v for k, v in user_doc.items() if k != "hashed_password"}
    return serialize_document(safe)


async def _issue_token_pair(
    db: Any,
    user_doc: dict[str, Any],
    *,
    client_type: str = "web",
) -> dict[str, Any]:
    user_id_obj: ObjectId = user_doc["_id"]
    user_id_str = str(user_id_obj)
    access_token, expires_in = create_access_token(user_id_str, user_doc["email"])
    raw_refresh, refresh_hash, refresh_expires = create_refresh_token(user_id_str)

    refresh_doc = build_refresh_token_document(
        user_id=user_id_obj,
        token_hash=refresh_hash,
        expires_at=refresh_expires,
        client_type=client_type,
    )
    await db["refresh_tokens"].insert_one(refresh_doc)

    return {
        "access_token": access_token,
        "refresh_token": raw_refresh,
        "token_type": "bearer",
        "expires_in": expires_in,
        "user": _sanitize_user(user_doc),
    }


async def register_user(
    db: Any,
    *,
    name: str,
    email: str,
    password: str,
    client_type: str = "web",
) -> dict[str, Any]:
    normalized_email = email.strip().lower()
    existing = await db["users"].find_one({"email": normalized_email})
    if existing is not None:
        raise ConflictError(
            "An account with this email address already exists.",
            code="EMAIL_ALREADY_EXISTS",
        )

    user_doc = build_user_document(
        name=name,
        email=normalized_email,
        hashed_password=hash_password(password),
    )

    try:
        result = await db["users"].insert_one(user_doc)
    except DuplicateKeyError as exc:
        raise ConflictError(
            "An account with this email address already exists.",
            code="EMAIL_ALREADY_EXISTS",
        ) from exc

    user_doc["_id"] = result.inserted_id
    return await _issue_token_pair(db, user_doc, client_type=client_type)


async def login_user(
    db: Any,
    *,
    email: str,
    password: str,
    client_type: str = "web",
) -> dict[str, Any]:
    normalized_email = email.strip().lower()
    user_doc = await db["users"].find_one({"email": normalized_email})
    if user_doc is None or not verify_password(password, user_doc.get("hashed_password", "")):
        raise UnauthorizedError(
            "Invalid email or password.",
            code="INVALID_CREDENTIALS",
        )

    if password_needs_rehash(user_doc["hashed_password"]):
        await db["users"].update_one(
            {"_id": user_doc["_id"]},
            {
                "$set": {
                    "hashed_password": hash_password(password),
                    "updated_at": utc_now(),
                }
            },
        )

    return await _issue_token_pair(db, user_doc, client_type=client_type)


async def refresh_session(db: Any, *, raw_refresh_token: str) -> dict[str, Any]:
    """Validate and rotate a refresh token. Revokes previous token on use."""
    if not raw_refresh_token:
        raise UnauthorizedError("Refresh token is required.", code="MISSING_REFRESH_TOKEN")

    payload = decode_token(raw_refresh_token, expected_type="refresh")
    user_id = parse_object_id(payload["sub"], "user_id")
    token_hash = hash_token(raw_refresh_token)
    now = utc_now()

    token_doc = await db["refresh_tokens"].find_one({"token_hash": token_hash})
    if token_doc is None:
        raise UnauthorizedError("Invalid or unknown refresh token.", code="INVALID_REFRESH_TOKEN")

    # Detect token reuse: if already revoked, revoke all active tokens for this user
    if token_doc.get("revoked_at") is not None:
        await db["refresh_tokens"].update_many(
            {"user_id": user_id, "revoked_at": None},
            {"$set": {"revoked_at": now}},
        )
        raise UnauthorizedError(
            "Refresh token has already been revoked. Please sign in again.",
            code="TOKEN_REUSE_DETECTED",
        )

    if ensure_utc(token_doc["expires_at"]) <= now:
        raise UnauthorizedError("Refresh token has expired.", code="REFRESH_TOKEN_EXPIRED")

    user_doc = await db["users"].find_one({"_id": user_id})
    if user_doc is None:
        raise UnauthorizedError("Account no longer exists.", code="USER_NOT_FOUND")

    # Revoke old token before issuing new pair
    await db["refresh_tokens"].update_one(
        {"_id": token_doc["_id"]},
        {"$set": {"revoked_at": now}},
    )

    client_type = token_doc.get("client_type", "web")
    return await _issue_token_pair(db, user_doc, client_type=client_type)


async def logout_session(db: Any, *, raw_refresh_token: str | None) -> None:
    """Revoke the provided refresh token if present."""
    if not raw_refresh_token:
        return
    token_hash = hash_token(raw_refresh_token)
    await db["refresh_tokens"].update_one(
        {"token_hash": token_hash, "revoked_at": None},
        {"$set": {"revoked_at": utc_now()}},
    )


async def request_password_reset(db: Any, *, email: str) -> ForgotPasswordResponse:
    """Generate a single-use password reset token without leaking account existence."""
    settings = get_settings()
    generic_message = (
        "If an account exists with that email address, password reset instructions have been prepared."
    )
    normalized_email = email.strip().lower()
    user_doc = await db["users"].find_one({"email": normalized_email})
    if user_doc is None:
        return ForgotPasswordResponse(message=generic_message)

    # Invalidate previous unused reset tokens for this user
    now = utc_now()
    await db["password_reset_tokens"].update_many(
        {"user_id": user_doc["_id"], "used_at": None},
        {"$set": {"used_at": now}},
    )

    raw_token, token_hash, expires_at = create_password_reset_token()
    reset_doc = build_password_reset_token_document(
        user_id=user_doc["_id"],
        token_hash=token_hash,
        expires_at=expires_at,
    )
    await db["password_reset_tokens"].insert_one(reset_doc)

    # Only surface token preview in non-production environments (no SMTP server required for local dev)
    preview = raw_token if not settings.is_production else None
    return ForgotPasswordResponse(message=generic_message, reset_token_preview=preview)


async def reset_password(db: Any, *, raw_token: str, new_password: str) -> None:
    """Consume a valid reset token, update the password, and revoke active sessions."""
    token_hash = hash_token(raw_token.strip())
    now = utc_now()

    reset_doc = await db["password_reset_tokens"].find_one({"token_hash": token_hash})
    if reset_doc is None or reset_doc.get("used_at") is not None:
        raise BadRequestError(
            "Invalid or already used password reset token.",
            code="INVALID_RESET_TOKEN",
        )
    if ensure_utc(reset_doc["expires_at"]) <= now:
        raise BadRequestError(
            "Password reset token has expired. Please request a new one.",
            code="RESET_TOKEN_EXPIRED",
        )

    user_id: ObjectId = reset_doc["user_id"]
    await db["users"].update_one(
        {"_id": user_id},
        {"$set": {"hashed_password": hash_password(new_password), "updated_at": now}},
    )
    await db["password_reset_tokens"].update_one(
        {"_id": reset_doc["_id"]},
        {"$set": {"used_at": now}},
    )
    # Revoke all existing refresh tokens so compromised sessions cannot persist
    await db["refresh_tokens"].update_many(
        {"user_id": user_id, "revoked_at": None},
        {"$set": {"revoked_at": now}},
    )
