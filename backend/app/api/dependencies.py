"""FastAPI dependencies for authentication and database access."""

from typing import Any

from bson import ObjectId
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.database import get_db
from app.core.exceptions import UnauthorizedError
from app.core.security import decode_token
from app.utils.object_id import parse_object_id

bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    """Authenticate the current user strictly from the validated Bearer JWT token.

    Never trusts any user_id supplied in request bodies, query strings, or headers.
    """
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise UnauthorizedError(
            "Authentication required. Provide a valid Bearer token.",
            code="MISSING_TOKEN",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_token(credentials.credentials, expected_type="access")
    user_oid: ObjectId = parse_object_id(payload["sub"], "user_id")

    user_doc = await db["users"].find_one({"_id": user_oid})
    if user_doc is None:
        raise UnauthorizedError(
            "Authenticated account could not be found.",
            code="USER_NOT_FOUND",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user_doc


def get_current_user_id(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> ObjectId:
    """Return the authenticated user's ObjectId."""
    return current_user["_id"]
