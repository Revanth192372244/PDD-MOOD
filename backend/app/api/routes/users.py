"""User profile, preferences, password update, export, and account deletion endpoints."""

from typing import Any

from bson import ObjectId
from fastapi import APIRouter, Depends, Response

from app.api.dependencies import get_current_user_id
from app.core.config import get_settings
from app.core.database import get_db
from app.schemas.common import MessageResponse
from app.schemas.user import (
    ChangePasswordRequest,
    DeleteAccountRequest,
    UserProfileUpdate,
    UserResponse,
)
from app.services import user_service

router = APIRouter(prefix="/users", tags=["Users"])


@router.get(
    "/profile",
    response_model=UserResponse,
    summary="Retrieve the authenticated user's profile and preferences",
)
async def get_profile(
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await user_service.get_user_profile(db, user_id)


@router.put(
    "/profile",
    response_model=UserResponse,
    summary="Update profile information and preferences",
)
async def update_profile(
    payload: UserProfileUpdate,
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await user_service.update_user_profile(db, user_id, payload)


@router.put(
    "/change-password",
    response_model=MessageResponse,
    summary="Change the authenticated user's password",
)
async def change_password(
    payload: ChangePasswordRequest,
    response: Response,
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> MessageResponse:
    await user_service.change_user_password(
        db,
        user_id,
        current_password=payload.current_password,
        new_password=payload.new_password,
    )
    settings = get_settings()
    response.delete_cookie(key=settings.refresh_cookie_name, path="/api/auth")
    return MessageResponse(message="Password updated successfully. Other sessions have been signed out.")


@router.get(
    "/export",
    summary="Export all personal moods, journals, and profile data as JSON",
)
async def export_data(
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    return await user_service.export_user_data(db, user_id)


@router.delete(
    "/account",
    response_model=MessageResponse,
    summary="Permanently delete the user account and all associated data",
)
async def delete_account(
    payload: DeleteAccountRequest,
    response: Response,
    user_id: ObjectId = Depends(get_current_user_id),
    db: Any = Depends(get_db),
) -> MessageResponse:
    await user_service.delete_user_account(db, user_id, password=payload.password)
    settings = get_settings()
    response.delete_cookie(key=settings.refresh_cookie_name, path="/api/auth")
    return MessageResponse(message="Your account and all personal records have been permanently deleted.")
