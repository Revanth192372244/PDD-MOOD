"""Mood tracking request and response schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.utils.constants import MOOD_CATALOG

MoodType = Literal[
    "very_happy",
    "happy",
    "neutral",
    "sad",
    "very_sad",
    "angry",
    "anxious",
    "stressed",
    "calm",
    "excited",
]


def _clean_tag_list(values: list[str] | None, *, max_items: int = 12) -> list[str]:
    if not values:
        return []
    cleaned: list[str] = []
    seen: set[str] = set()
    for item in values:
        tag = item.strip()
        if not tag:
            continue
        if len(tag) > 40:
            raise ValueError("Tags and activities must be 40 characters or fewer.")
        key = tag.lower()
        if key not in seen:
            seen.add(key)
            cleaned.append(tag)
        if len(cleaned) >= max_items:
            break
    return cleaned


class MoodCreateRequest(BaseModel):
    mood: MoodType
    intensity: int = Field(ge=1, le=10)
    notes: str | None = Field(default=None, max_length=2000)
    emotion_tags: list[str] = Field(default_factory=list)
    activities: list[str] = Field(default_factory=list)
    sleep_quality: int | None = Field(default=None, ge=1, le=10)
    stress_level: int | None = Field(default=None, ge=1, le=10)
    recorded_at: datetime | None = None
    allow_multiple_today: bool = True

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned if cleaned else None

    @field_validator("emotion_tags")
    @classmethod
    def clean_emotion_tags(cls, value: list[str]) -> list[str]:
        return _clean_tag_list(value)

    @field_validator("activities")
    @classmethod
    def clean_activities(cls, value: list[str]) -> list[str]:
        return _clean_tag_list(value)


class MoodUpdateRequest(BaseModel):
    mood: MoodType | None = None
    intensity: int | None = Field(default=None, ge=1, le=10)
    notes: str | None = Field(default=None, max_length=2000)
    emotion_tags: list[str] | None = None
    activities: list[str] | None = None
    sleep_quality: int | None = Field(default=None, ge=1, le=10)
    stress_level: int | None = Field(default=None, ge=1, le=10)
    recorded_at: datetime | None = None

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned if cleaned else None

    @field_validator("emotion_tags")
    @classmethod
    def clean_emotion_tags(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        return _clean_tag_list(value)

    @field_validator("activities")
    @classmethod
    def clean_activities(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        return _clean_tag_list(value)


class MoodResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    mood: MoodType
    mood_label: str
    mood_score: int
    intensity: int
    notes: str | None = None
    emotion_tags: list[str] = Field(default_factory=list)
    activities: list[str] = Field(default_factory=list)
    sleep_quality: int | None = None
    stress_level: int | None = None
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class MoodCreateResponse(MoodResponse):
    duplicate_today_count: int = 0
    warning: str | None = None


class TodayMoodSummary(BaseModel):
    date: str
    count: int
    latest_mood: MoodResponse | None = None
    entries: list[MoodResponse] = Field(default_factory=list)
    average_intensity: float | None = None


def enrich_mood_response(doc: dict) -> dict:
    """Attach canonical mood_label and mood_score to a serialized mood dict."""
    meta = MOOD_CATALOG.get(doc["mood"], {"label": doc["mood"], "score": 3})
    doc["mood_label"] = meta["label"]
    doc["mood_score"] = meta["score"]
    return doc
