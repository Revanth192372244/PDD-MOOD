"""Application configuration loaded from environment variables."""

from functools import lru_cache
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Centralized, validated settings for the FastAPI backend."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "SerenePulse Mood Tracker API"
    app_version: str = "1.0.0"
    environment: Literal["development", "staging", "production", "test"] = "development"
    debug: bool = False

    # MongoDB Atlas
    mongodb_uri: str = Field(default="")
    database_name: str = Field(default="mood_tracker_db")
    test_database_name: str = Field(default="mood_tracker_test_db")

    # JWT & auth
    jwt_secret_key: str = Field(default="dev-only-insecure-secret-change-me-immediately-123456")
    jwt_algorithm: Literal["HS256", "HS384", "HS512"] = "HS256"
    access_token_expire_minutes: int = Field(default=30, ge=5, le=1440)
    refresh_token_expire_days: int = Field(default=7, ge=1, le=90)
    password_reset_expire_minutes: int = Field(default=30, ge=5, le=120)

    # CORS
    frontend_url: str = "http://localhost:5173"
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Web cookie settings (mobile clients use Authorization header + JSON refresh_token)
    cookie_secure: bool = False
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"
    refresh_cookie_name: str = "sp_refresh_token"

    # Auth rate limiting
    rate_limit_enabled: bool = True
    auth_rate_limit_per_minute: int = Field(default=20, ge=1, le=1000)

    @field_validator("database_name", "test_database_name")
    @classmethod
    def strip_db_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Database name cannot be empty.")
        return cleaned

    @property
    def cors_origins(self) -> list[str]:
        """Return deduplicated list of allowed CORS origins without wildcards."""
        raw = [self.frontend_url, *self.allowed_origins.split(",")]
        origins: list[str] = []
        for item in raw:
            origin = item.strip().rstrip("/")
            if origin and origin != "*" and origin not in origins:
                origins.append(origin)
        return origins

    @property
    def mongodb_configured(self) -> bool:
        """Check whether MONGODB_URI appears configured with a real host."""
        uri = self.mongodb_uri.strip()
        if not uri:
            return False
        placeholder_markers = (
            "<YOUR_CLUSTER_HOST>",
            "<CLUSTER_HOST>",
            "<USERNAME>",
            "<PASSWORD>",
        )
        return not any(marker in uri for marker in placeholder_markers)

    @property
    def is_production(self) -> bool:
        return self.environment == "production"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()
