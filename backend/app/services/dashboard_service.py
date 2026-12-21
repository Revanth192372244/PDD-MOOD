"""Dashboard summary, recent items, and data-driven wellness insights service."""

from collections import Counter
from datetime import timedelta
from typing import Any

from bson import ObjectId

from app.schemas.mood import enrich_mood_response
from app.services.analytics_service import (
    compute_activity_correlations,
    compute_daily_trends,
    compute_day_of_week,
    compute_distribution,
)
from app.services.journal_service import list_journals
from app.services.mood_service import list_moods
from app.utils.constants import MOOD_LABELS, MOOD_SCORES
from app.utils.datetime_utils import calculate_streaks, day_bounds_utc, ensure_utc, utc_now
from app.utils.object_id import serialize_document


async def get_dashboard_summary(db: Any, user_id: ObjectId) -> dict[str, Any]:
    user_doc = await db["users"].find_one({"_id": user_id})
    user_name = user_doc["name"] if user_doc else "Friend"

    now = utc_now()
    today = now.date()
    day_start, day_end = day_bounds_utc(today)
    week_start_dt, _ = day_bounds_utc(today - timedelta(days=6))

    all_moods = await db["moods"].find({"user_id": user_id}).sort("recorded_at", -1).to_list(length=None)
    total_journals = await db["journals"].count_documents({"user_id": user_id})

    today_moods = [
        d for d in all_moods if day_start <= ensure_utc(d["recorded_at"]) < day_end
    ]
    latest_today = (
        enrich_mood_response(serialize_document(today_moods[0]))
        if today_moods
        else None
    )

    logged_dates = {ensure_utc(d["recorded_at"]).date() for d in all_moods}
    current_streak, longest_streak = calculate_streaks(logged_dates, today=today)

    weekly_moods = [
        d for d in all_moods if ensure_utc(d["recorded_at"]) >= week_start_dt
    ]
    weekly_moods_asc = list(reversed(weekly_moods))

    weekly_avg_score = (
        round(sum(MOOD_SCORES.get(d["mood"], 3) for d in weekly_moods) / len(weekly_moods), 2)
        if weekly_moods
        else None
    )
    weekly_avg_intensity = (
        round(sum(d["intensity"] for d in weekly_moods) / len(weekly_moods), 1)
        if weekly_moods
        else None
    )

    return {
        "user_name": user_name,
        "today_date": today.isoformat(),
        "today_mood_count": len(today_moods),
        "today_latest_mood": latest_today,
        "total_moods": len(all_moods),
        "total_journals": total_journals,
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "weekly_avg_score": weekly_avg_score,
        "weekly_avg_intensity": weekly_avg_intensity,
        "weekly_overview": compute_daily_trends(weekly_moods_asc),
        "mood_distribution": compute_distribution(all_moods),
    }


async def get_recent_moods(db: Any, user_id: ObjectId, *, limit: int = 5) -> list[dict[str, Any]]:
    data = await list_moods(db, user_id, page=1, page_size=limit)
    return data["items"]


async def get_recent_journals(db: Any, user_id: ObjectId, *, limit: int = 4) -> list[dict[str, Any]]:
    data = await list_journals(db, user_id, page=1, page_size=limit)
    return data["items"]


async def get_wellness_insights(db: Any, user_id: ObjectId) -> dict[str, Any]:
    """Generate personalized wellness insights derived strictly from recorded DB data."""
    all_moods = await db["moods"].find({"user_id": user_id}).sort("recorded_at", -1).to_list(length=None)
    count = len(all_moods)
    insights: list[dict[str, str]] = []

    if count == 0:
        insights.append(
            {
                "id": "get-started",
                "category": "onboarding",
                "title": "Start your emotional baseline",
                "description": "Record your first daily mood check-in to unlock personalized patterns, streaks, and activity insights.",
                "tone": "info",
            }
        )
        return {"insights": insights, "based_on_entries": 0}

    # 1. Most frequent recent mood
    recent = all_moods[:14]
    dominant_key, dominant_cnt = Counter(d["mood"] for d in recent).most_common(1)[0]
    dominant_label = MOOD_LABELS.get(dominant_key, dominant_key)
    insights.append(
        {
            "id": "dominant-mood",
            "category": "pattern",
            "title": f"Most common state: {dominant_label}",
            "description": (
                f"In your last {len(recent)} check-in{'s' if len(recent) != 1 else ''}, "
                f"{dominant_label} appeared {dominant_cnt} time{'s' if dominant_cnt != 1 else ''}."
            ),
            "tone": "positive" if MOOD_SCORES.get(dominant_key, 3) >= 4 else "gentle",
        }
    )

    # 2. Streak insight
    logged_dates = {ensure_utc(d["recorded_at"]).date() for d in all_moods}
    current_streak, longest_streak = calculate_streaks(logged_dates)
    if current_streak >= 3:
        insights.append(
            {
                "id": "streak-momentum",
                "category": "consistency",
                "title": f"{current_streak}-day check-in streak",
                "description": (
                    f"Consistent reflection helps reveal trends. Your longest streak so far is {longest_streak} day{'s' if longest_streak != 1 else ''}."
                ),
                "tone": "positive",
            }
        )
    elif current_streak == 0:
        insights.append(
            {
                "id": "streak-gentle-nudge",
                "category": "consistency",
                "title": "Ready for today's check-in?",
                "description": "Logging even one brief check-in today restarts your tracking streak and sharpens your analytics.",
                "tone": "info",
            }
        )

    # 3. Sleep correlation insight
    sleep_entries = [d for d in all_moods if d.get("sleep_quality") is not None]
    if len(sleep_entries) >= 3:
        good_sleep = [MOOD_SCORES.get(d["mood"], 3) for d in sleep_entries if d["sleep_quality"] >= 7]
        low_sleep = [MOOD_SCORES.get(d["mood"], 3) for d in sleep_entries if d["sleep_quality"] <= 4]
        if good_sleep and low_sleep:
            diff = round((sum(good_sleep) / len(good_sleep)) - (sum(low_sleep) / len(low_sleep)), 1)
            if diff >= 0.4:
                insights.append(
                    {
                        "id": "sleep-mood-link",
                        "category": "wellbeing",
                        "title": "Stronger sleep aligns with brighter moods",
                        "description": (
                            f"On days with sleep quality 7+, your average mood score is {diff:.1f} points higher than low-sleep days."
                        ),
                        "tone": "positive",
                    }
                )

    # 4. Stress awareness
    stress_entries = [d["stress_level"] for d in all_moods[:14] if d.get("stress_level") is not None]
    if len(stress_entries) >= 3:
        avg_stress = round(sum(stress_entries) / len(stress_entries), 1)
        if avg_stress >= 6.5:
            insights.append(
                {
                    "id": "stress-elevated",
                    "category": "self-care",
                    "title": f"Elevated stress average ({avg_stress}/10)",
                    "description": "Recent entries show higher stress levels. Consider adding a short break, breathing exercise, or reflective journal note.",
                    "tone": "gentle",
                }
            )
        elif avg_stress <= 4.0:
            insights.append(
                {
                    "id": "stress-steady",
                    "category": "self-care",
                    "title": f"Steady stress levels ({avg_stress}/10)",
                    "description": "Your recent stress ratings stay relatively low—keep noting the habits supporting that balance.",
                    "tone": "positive",
                }
            )

    # 5. Best activity insight
    activities, sufficient = compute_activity_correlations(all_moods)
    if sufficient and activities:
        top_act = activities[0]
        insights.append(
            {
                "id": "top-activity",
                "category": "habits",
                "title": f"'{top_act['activity']}' pairs with higher mood scores",
                "description": (
                    f"Across {top_act['count']} logged entries, {top_act['activity']} averages a {top_act['avg_score']:.1f}/5 mood score."
                ),
                "tone": "positive",
            }
        )

    # 6. Best day of the week
    if count >= 5:
        by_day = [d for d in compute_day_of_week(all_moods) if d["count"] > 0]
        if len(by_day) >= 2:
            best_day = max(by_day, key=lambda x: x["avg_score"])
            insights.append(
                {
                    "id": "best-weekday",
                    "category": "pattern",
                    "title": f"Brightest day pattern: {best_day['day']}",
                    "description": (
                        f"Your highest average mood score ({best_day['avg_score']:.1f}/5) occurs on {best_day['day']} across {best_day['count']} entries."
                    ),
                    "tone": "info",
                }
            )

    return {"insights": insights[:5], "based_on_entries": count}
