"""Authentication REST endpoints (compatible with web and future mobile clients)."""

from typing import Any

from fastapi import APIRouter, Body, Depends, Request, Response, status

from app.api.dependencies import get_current_user
from app.core.config import get_settings
from app.core.database import get_db
from app.core.rate_limit import rate_limit_auth
from app.models.user import DEFAULT_USER_PREFERENCES
from app.schemas.auth import (
    AuthTokenResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    LogoutRequest,
    RefreshTokenRequest,
    RegisterRequest,
    ResetPasswordRequest,
)
from app.schemas.common import MessageResponse
from app.schemas.user import UserResponse
from app.services import auth_service
from app.utils.object_id import serialize_document

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_refresh_cookie(response: Response, refresh_token: str) -> None:
    settings = get_settings()
    max_age = settings.refresh_token_expire_days * 24 * 60 * 60
    response.set_cookie(
        key=settings.refresh_cookie_name,
        value=refresh_token,
        max_age=max_age,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/api/auth",
    )


def _clear_refresh_cookie(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(
        key=settings.refresh_cookie_name,
        path="/api/auth",
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
    )


@router.post(
    "/register",
    response_model=AuthTokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account",
    dependencies=[Depends(rate_limit_auth("register"))],
)
async def register(
    payload: RegisterRequest,
    response: Response,
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    tokens = await auth_service.register_user(
        db,
        name=payload.name,
        email=payload.email,
        password=payload.password,
        client_type=payload.client_type,
    )
    if payload.client_type == "web":
        _set_refresh_cookie(response, tokens["refresh_token"])
    return tokens


@router.post(
    "/login",
    response_model=AuthTokenResponse,
    summary="Authenticate and obtain JWT access and refresh tokens",
    dependencies=[Depends(rate_limit_auth("login"))],
)
async def login(
    payload: LoginRequest,
    response: Response,
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    tokens = await auth_service.login_user(
        db,
        email=payload.email,
        password=payload.password,
        client_type=payload.client_type,
    )
    if payload.client_type == "web":
        _set_refresh_cookie(response, tokens["refresh_token"])
    return tokens


@router.post(
    "/refresh",
    response_model=AuthTokenResponse,
    summary="Rotate refresh token and issue a fresh access token",
    dependencies=[Depends(rate_limit_auth("refresh"))],
)
async def refresh(
    request: Request,
    response: Response,
    payload: RefreshTokenRequest | None = Body(default=None),
    db: Any = Depends(get_db),
) -> dict[str, Any]:
    settings = get_settings()
    raw_token = (
        (payload.refresh_token if payload else None)
        or request.cookies.get(settings.refresh_cookie_name)
    )
    tokens = await auth_service.refresh_session(db, raw_refresh_token=raw_token or "")
    if request.cookies.get(settings.refresh_cookie_name):
        _set_refresh_cookie(response, tokens["refresh_token"])
    return tokens


@router.post(
    "/logout",
    response_model=MessageResponse,
    summary="Revoke refresh token and clear session cookie",
)
async def logout(
    request: Request,
    response: Response,
    payload: LogoutRequest | None = Body(default=None),
    db: Any = Depends(get_db),
) -> MessageResponse:
    settings = get_settings()
    raw_token = (
        (payload.refresh_token if payload else None)
        or request.cookies.get(settings.refresh_cookie_name)
    )
    await auth_service.logout_session(db, raw_refresh_token=raw_token)
    _clear_refresh_cookie(response)
    return MessageResponse(message="Logged out successfully.")


@router.post(
    "/forgot-password",
    response_model=ForgotPasswordResponse,
    summary="Request a password reset token",
    dependencies=[Depends(rate_limit_auth("forgot_password", max_requests=10))],
)
async def forgot_password(
    payload: ForgotPasswordRequest,
    db: Any = Depends(get_db),
) -> ForgotPasswordResponse:
    return await auth_service.request_password_reset(db, email=payload.email)


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    summary="Reset password using a single-use reset token",
    dependencies=[Depends(rate_limit_auth("reset_password", max_requests=10))],
)
async def reset_password(
    payload: ResetPasswordRequest,
    response: Response,
    db: Any = Depends(get_db),
) -> MessageResponse:
    await auth_service.reset_password(
        db,
        raw_token=payload.token,
        new_password=payload.new_password,
    )
    _clear_refresh_cookie(response)
    return MessageResponse(message="Password has been reset successfully. Please sign in.")


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get the currently authenticated user",
)
async def get_me(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    safe = {k: v for k, v in current_user.items() if k != "hashed_password"}
    safe["preferences"] = {**DEFAULT_USER_PREFERENCES, **(safe.get("preferences") or {})}
    return serialize_document(safe)
