"""Domain constants for moods, emotion tags, and activities."""

from typing import TypedDict


class MoodMeta(TypedDict):
    key: str
    label: str
    score: int
    color: str
    category: str


MOOD_CATALOG: dict[str, MoodMeta] = {
    "very_happy": {
        "key": "very_happy",
        "label": "Very Happy",
        "score": 5,
        "color": "#5EC99A",
        "category": "positive",
    },
    "excited": {
        "key": "excited",
        "label": "Excited",
        "score": 5,
        "color": "#8B7CF6",
        "category": "positive",
    },
    "happy": {
        "key": "happy",
        "label": "Happy",
        "score": 4,
        "color": "#8ED6B5",
        "category": "positive",
    },
    "calm": {
        "key": "calm",
        "label": "Calm",
        "score": 4,
        "color": "#83BDF2",
        "category": "positive",
    },
    "neutral": {
        "key": "neutral",
        "label": "Neutral",
        "score": 3,
        "color": "#B8BCD4",
        "category": "neutral",
    },
    "anxious": {
        "key": "anxious",
        "label": "Anxious",
        "score": 2,
        "color": "#F6C27C",
        "category": "challenging",
    },
    "stressed": {
        "key": "stressed",
        "label": "Stressed",
        "score": 2,
        "color": "#F29D83",
        "category": "challenging",
    },
    "sad": {
        "key": "sad",
        "label": "Sad",
        "score": 2,
        "color": "#7BA3DA",
        "category": "challenging",
    },
    "very_sad": {
        "key": "very_sad",
        "label": "Very Sad",
        "score": 1,
        "color": "#6D78B8",
        "category": "challenging",
    },
    "angry": {
        "key": "angry",
        "label": "Angry",
        "score": 1,
        "color": "#E87A8A",
        "category": "challenging",
    },
}

VALID_MOODS: tuple[str, ...] = tuple(MOOD_CATALOG.keys())

MOOD_LABELS: dict[str, str] = {k: v["label"] for k, v in MOOD_CATALOG.items()}
MOOD_SCORES: dict[str, int] = {k: v["score"] for k, v in MOOD_CATALOG.items()}
MOOD_COLORS: dict[str, str] = {k: v["color"] for k, v in MOOD_CATALOG.items()}

SUGGESTED_EMOTION_TAGS: list[str] = [
    "Grateful",
    "Hopeful",
    "Motivated",
    "Peaceful",
    "Proud",
    "Content",
    "Overwhelmed",
    "Tired",
    "Lonely",
    "Frustrated",
    "Focused",
    "Energized",
    "Restless",
    "Reflective",
]

SUGGESTED_ACTIVITIES: list[str] = [
    "Exercise",
    "Work",
    "Study",
    "Sleep",
    "Socializing",
    "Meditation",
    "Walking",
    "Reading",
    "Music",
    "Cooking",
    "Nature",
    "Family",
    "Gaming",
    "Journaling",
]
