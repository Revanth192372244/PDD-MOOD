"""Analytics and dashboard response schemas."""

from pydantic import BaseModel

from app.schemas.journal import JournalResponse
from app.schemas.mood import MoodResponse


class MoodDistributionItem(BaseModel):
    mood: str
    label: str
    count: int
    percentage: float
    color: str
    avg_intensity: float


class TrendPoint(BaseModel):
    period: str
    label: str
    avg_score: float
    avg_intensity: float
    avg_stress: float | None = None
    avg_sleep: float | None = None
    count: int
    dominant_mood: str
    dominant_mood_label: str


class EmotionFrequencyItem(BaseModel):
    tag: str
    count: int
    percentage: float


class DayOfWeekItem(BaseModel):
    day_index: int
    day: str
    count: int
    avg_score: float
    avg_intensity: float


class ActivityCorrelationItem(BaseModel):
    activity: str
    count: int
    avg_score: float
    avg_intensity: float
    dominant_mood: str
    dominant_mood_label: str


class AnalyticsOverviewResponse(BaseModel):
    total_moods: int
    total_journals: int
    avg_mood_score: float | None = None
    avg_intensity: float | None = None
    avg_sleep_quality: float | None = None
    avg_stress_level: float | None = None
    most_frequent_mood: str | None = None
    most_frequent_mood_label: str | None = None
    current_streak: int
    longest_streak: int
    date_range_start: str | None = None
    date_range_end: str | None = None


class AnalyticsDistributionResponse(BaseModel):
    total: int
    items: list[MoodDistributionItem]


class AnalyticsTrendResponse(BaseModel):
    granularity: str
    points: list[TrendPoint]


class AnalyticsFullTrendsResponse(BaseModel):
    daily: list[TrendPoint]
    weekly: list[TrendPoint]
    monthly: list[TrendPoint]
    top_emotions: list[EmotionFrequencyItem]
    by_day_of_week: list[DayOfWeekItem]
    activity_correlations: list[ActivityCorrelationItem]
    has_sufficient_activity_data: bool
    intensity_buckets: list[dict]


class WellnessInsight(BaseModel):
    id: str
    category: str
    title: str
    description: str
    tone: str


class DashboardSummaryResponse(BaseModel):
    user_name: str
    today_date: str
    today_mood_count: int
    today_latest_mood: MoodResponse | None = None
    total_moods: int
    total_journals: int
    current_streak: int
    longest_streak: int
    weekly_avg_score: float | None = None
    weekly_avg_intensity: float | None = None
    weekly_overview: list[TrendPoint]
    mood_distribution: list[MoodDistributionItem]


class DashboardInsightsResponse(BaseModel):
    insights: list[WellnessInsight]
    based_on_entries: int
