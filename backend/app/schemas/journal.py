"""Personal journal request and response schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


def _clean_tags(values: list[str] | None, *, max_items: int = 12) -> list[str]:
    if not values:
        return []
    cleaned: list[str] = []
    seen: set[str] = set()
    for item in values:
        tag = item.strip()
        if not tag:
            continue
        if len(tag) > 40:
            raise ValueError("Emotion tags must be 40 characters or fewer.")
        lower = tag.lower()
        if lower not in seen:
            seen.add(lower)
            cleaned.append(tag)
        if len(cleaned) >= max_items:
            break
    return cleaned


class JournalCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    content: str = Field(min_length=1, max_length=15000)
    emotion_tags: list[str] = Field(default_factory=list)
    mood_id: str | None = None

    @field_validator("title", "content")
    @classmethod
    def strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field cannot be blank.")
        return cleaned

    @field_validator("emotion_tags")
    @classmethod
    def clean_emotion_tags(cls, value: list[str]) -> list[str]:
        return _clean_tags(value)


class JournalUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    content: str | None = Field(default=None, min_length=1, max_length=15000)
    emotion_tags: list[str] | None = None
    mood_id: str | None = None

    @field_validator("title", "content")
    @classmethod
    def strip_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field cannot be blank.")
        return cleaned

    @field_validator("emotion_tags")
    @classmethod
    def clean_emotion_tags(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        return _clean_tags(value)


class LinkedMoodPreview(BaseModel):
    id: str
    mood: str
    mood_label: str
    intensity: int
    recorded_at: datetime


class JournalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    title: str
    content: str
    emotion_tags: list[str] = Field(default_factory=list)
    mood_id: str | None = None
    linked_mood: LinkedMoodPreview | None = None
    created_at: datetime
    updated_at: datetime
