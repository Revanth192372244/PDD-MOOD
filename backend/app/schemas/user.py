"""User profile, preferences, and account management schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class UserPreferences(BaseModel):
    daily_reminder_enabled: bool = True
    daily_reminder_time: str = Field(default="20:00", pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    weekly_summary_email: bool = True
    wellness_insights_enabled: bool = True
    private_journal_lock: bool = False
    share_anonymous_analytics: bool = False
    theme: Literal["light", "calm-lavender", "soft-mint"] = "light"
    timezone: str = Field(default="UTC", max_length=64)


class UserPreferencesUpdate(BaseModel):
    daily_reminder_enabled: bool | None = None
    daily_reminder_time: str | None = Field(default=None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    weekly_summary_email: bool | None = None
    wellness_insights_enabled: bool | None = None
    private_journal_lock: bool | None = None
    share_anonymous_analytics: bool | None = None
    theme: Literal["light", "calm-lavender", "soft-mint"] | None = None
    timezone: str | None = Field(default=None, max_length=64)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    email: EmailStr
    profile_image: str | None = None
    preferences: UserPreferences = Field(default_factory=UserPreferences)
    created_at: datetime
    updated_at: datetime


class UserProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    profile_image: str | None = Field(default=None, max_length=500)
    preferences: UserPreferencesUpdate | None = None

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Name must be at least 2 characters.")
        return cleaned

    @field_validator("profile_image")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        if value is None or value.strip() == "":
            return None
        cleaned = value.strip()
        if not (cleaned.startswith("https://") or cleaned.startswith("http://")):
            raise ValueError("Profile image must be a valid HTTP(S) URL.")
        return cleaned


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        if len(value) < 8:
            raise ValueError("New password must be at least 8 characters.")
        if not any(ch.isalpha() for ch in value) or not any(ch.isdigit() for ch in value):
            raise ValueError("New password must contain at least one letter and one number.")
        return value


class DeleteAccountRequest(BaseModel):
    password: str = Field(min_length=1, max_length=128)
    confirm_text: Literal["DELETE"] = "DELETE"
