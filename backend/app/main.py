"""FastAPI application entrypoint for SerenePulse Mood Tracker."""

import logging
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import analytics, auth, dashboard, journals, moods, users
from app.core.config import get_settings
from app.core.database import db_manager
from app.core.exceptions import AppError
from app.utils.constants import MOOD_CATALOG, SUGGESTED_ACTIVITIES, SUGGESTED_EMOTION_TAGS

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    if settings.is_production and (
        len(settings.jwt_secret_key) < 32 or "change-me" in settings.jwt_secret_key
    ):
        raise RuntimeError("JWT_SECRET_KEY must be a strong secret (>=32 chars) in production.")

    await db_manager.connect(settings)
    try:
        yield
    finally:
        await db_manager.close()


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Platform-independent REST API for mood tracking, personal journaling, and "
            "wellness analytics. Shared between the React web application and the future "
            "React Native Android/iOS mobile application."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    # CORS restricted strictly to approved origins
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "Accept", "X-Client-Platform"],
        expose_headers=["Retry-After"],
    )

    # Baseline security headers on all responses
    @app.middleware("http")
    async def add_security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        if settings.is_production:
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response

    # Structured error handlers (never leak stack traces or credentials)
    @app.exception_handler(AppError)
    async def app_error_handler(_request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "code": exc.code,
                    "message": exc.message,
                    "details": exc.details,
                }
            },
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        formatted = [
            {
                "field": ".".join(str(part) for part in err.get("loc", []) if part != "body"),
                "message": err.get("msg", "Invalid value"),
            }
            for err in exc.errors()
        ]
        return JSONResponse(
            status_code=422,
            content={
                "error": {
                    "code": "VALIDATION_ERROR",
                    "message": "Please check your input fields and try again.",
                    "details": formatted,
                }
            },
        )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "code": "HTTP_ERROR",
                    "message": str(exc.detail),
                    "details": None,
                }
            },
            headers=exc.headers,
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
        logger.error("Unhandled server exception (%s).", type(exc).__name__)
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": "An unexpected server error occurred. Please try again later.",
                    "details": None,
                }
            },
        )

    # Register REST API routers under /api (shared by web and future mobile clients)
    api_prefix = "/api"
    app.include_router(auth.router, prefix=api_prefix)
    app.include_router(users.router, prefix=api_prefix)
    app.include_router(moods.router, prefix=api_prefix)
    app.include_router(journals.router, prefix=api_prefix)
    app.include_router(analytics.router, prefix=api_prefix)
    app.include_router(dashboard.router, prefix=api_prefix)

    @app.get("/", tags=["System"], summary="API root information")
    async def root() -> dict[str, Any]:
        return {
            "service": settings.app_name,
            "version": settings.app_version,
            "docs": "/docs",
            "redoc": "/redoc",
            "health": "/api/health",
        }

    @app.get("/api/health", tags=["System"], summary="Service and database health check")
    async def health_check() -> dict[str, Any]:
        db_ok = await db_manager.ping()
        status_label = db_manager.status if not db_ok else "connected"
        return {
            "status": "ok" if db_ok else "degraded",
            "version": settings.app_version,
            "environment": settings.environment,
            "database": status_label,
        }

    @app.get(
        "/api/meta/mood-options",
        tags=["Metadata"],
        summary="Canonical mood options, emotion tags, and activities (web + mobile)",
    )
    async def get_mood_options() -> dict[str, Any]:
        return {
            "moods": list(MOOD_CATALOG.values()),
            "suggested_emotion_tags": SUGGESTED_EMOTION_TAGS,
            "suggested_activities": SUGGESTED_ACTIVITIES,
        }

    return app


app = create_app()
