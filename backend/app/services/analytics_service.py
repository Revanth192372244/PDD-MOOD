"""Analytics calculations derived strictly from the authenticated user's MongoDB records.

Never exposes private journal content.
"""

from collections import Counter, defaultdict
from datetime import date, timedelta
from typing import Any

from bson import ObjectId

from app.utils.constants import MOOD_COLORS, MOOD_LABELS, MOOD_SCORES
from app.utils.datetime_utils import calculate_streaks, ensure_utc, parse_date_bounds

DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


async def _fetch_user_moods(
    db: Any,
    user_id: ObjectId,
    *,
    start_date: date | None = None,
    end_date: date | None = None,
) -> list[dict[str, Any]]:
    query: dict[str, Any] = {"user_id": user_id}
    start_dt, end_dt = parse_date_bounds(start_date, end_date)
    if start_dt or end_dt:
        date_filter: dict[str, Any] = {}
        if start_dt:
            date_filter["$gte"] = start_dt
        if end_dt:
            date_filter["$lt"] = end_dt
        query["recorded_at"] = date_filter

    cursor = db["moods"].find(query).sort("recorded_at", 1)
    return await cursor.to_list(length=None)


def _group_trend_points(
    docs: list[dict[str, Any]],
    key_fn,
    label_fn,
) -> list[dict[str, Any]]:
    buckets: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for doc in docs:
        dt = ensure_utc(doc["recorded_at"])
        buckets[key_fn(dt)].append(doc)

    points: list[dict[str, Any]] = []
    for period in sorted(buckets.keys()):
        items = buckets[period]
        scores = [MOOD_SCORES.get(item["mood"], 3) for item in items]
        intensities = [item["intensity"] for item in items]
        stresses = [item["stress_level"] for item in items if item.get("stress_level") is not None]
        sleeps = [item["sleep_quality"] for item in items if item.get("sleep_quality") is not None]
        dominant = Counter(item["mood"] for item in items).most_common(1)[0][0]

        points.append(
            {
                "period": period,
                "label": label_fn(period),
                "avg_score": round(sum(scores) / len(scores), 2),
                "avg_intensity": round(sum(intensities) / len(intensities), 2),
                "avg_stress": round(sum(stresses) / len(stresses), 2) if stresses else None,
                "avg_sleep": round(sum(sleeps) / len(sleeps), 2) if sleeps else None,
                "count": len(items),
                "dominant_mood": dominant,
                "dominant_mood_label": MOOD_LABELS.get(dominant, dominant),
            }
        )
    return points


def compute_distribution(docs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    total = len(docs)
    if total == 0:
        return []

    grouped: dict[str, list[int]] = defaultdict(list)
    for doc in docs:
        grouped[doc["mood"]].append(doc["intensity"])

    items: list[dict[str, Any]] = []
    for mood_key, intensities in grouped.items():
        count = len(intensities)
        items.append(
            {
                "mood": mood_key,
                "label": MOOD_LABELS.get(mood_key, mood_key),
                "count": count,
                "percentage": round((count / total) * 100, 1),
                "color": MOOD_COLORS.get(mood_key, "#8B7CF6"),
                "avg_intensity": round(sum(intensities) / count, 1),
            }
        )
    items.sort(key=lambda x: x["count"], reverse=True)
    return items


def compute_daily_trends(docs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return _group_trend_points(
        docs,
        lambda dt: dt.date().isoformat(),
        lambda period: date.fromisoformat(period).strftime("%b %d"),
    )


def compute_weekly_trends(docs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    def week_key(dt) -> str:
        iso_year, iso_week, _ = dt.isocalendar()
        return f"{iso_year}-W{iso_week:02d}"

    def week_label(period: str) -> str:
        year_s, week_s = period.split("-W")
        monday = date.fromisocalendar(int(year_s), int(week_s), 1)
        return f"Wk {monday.strftime('%b %d')}"

    return _group_trend_points(docs, week_key, week_label)


def compute_monthly_trends(docs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    def month_label(period: str) -> str:
        year_s, month_s = period.split("-")
        return date(int(year_s), int(month_s), 1).strftime("%b %Y")

    return _group_trend_points(
        docs,
        lambda dt: dt.strftime("%Y-%m"),
        month_label,
    )


def compute_top_emotions(docs: list[dict[str, Any]], *, limit: int = 10) -> list[dict[str, Any]]:
    counter: Counter[str] = Counter()
    display_case: dict[str, str] = {}
    for doc in docs:
        for tag in doc.get("emotion_tags") or []:
            key = tag.strip().lower()
            if not key:
                continue
            counter[key] += 1
            display_case.setdefault(key, tag.strip())

    total_tags = sum(counter.values())
    if total_tags == 0:
        return []

    return [
        {
            "tag": display_case[key],
            "count": count,
            "percentage": round((count / total_tags) * 100, 1),
        }
        for key, count in counter.most_common(limit)
    ]


def compute_day_of_week(docs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    buckets: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for doc in docs:
        dt = ensure_utc(doc["recorded_at"])
        buckets[dt.weekday()].append(doc)

    result: list[dict[str, Any]] = []
    for idx, name in enumerate(DAY_NAMES):
        items = buckets.get(idx, [])
        if items:
            avg_score = round(sum(MOOD_SCORES.get(i["mood"], 3) for i in items) / len(items), 2)
            avg_intensity = round(sum(i["intensity"] for i in items) / len(items), 2)
        else:
            avg_score = 0.0
            avg_intensity = 0.0
        result.append(
            {
                "day_index": idx,
                "day": name[:3],
                "count": len(items),
                "avg_score": avg_score,
                "avg_intensity": avg_intensity,
            }
        )
    return result


def compute_activity_correlations(docs: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], bool]:
    buckets: dict[str, list[dict[str, Any]]] = defaultdict(list)
    display_names: dict[str, str] = {}
    for doc in docs:
        for act in doc.get("activities") or []:
            key = act.strip().lower()
            if not key:
                continue
            buckets[key].append(doc)
            display_names.setdefault(key, act.strip())

    items: list[dict[str, Any]] = []
    for key, entries in buckets.items():
        if len(entries) < 1:
            continue
        dominant = Counter(e["mood"] for e in entries).most_common(1)[0][0]
        items.append(
            {
                "activity": display_names[key],
                "count": len(entries),
                "avg_score": round(
                    sum(MOOD_SCORES.get(e["mood"], 3) for e in entries) / len(entries), 2
                ),
                "avg_intensity": round(
                    sum(e["intensity"] for e in entries) / len(entries), 2
                ),
                "dominant_mood": dominant,
                "dominant_mood_label": MOOD_LABELS.get(dominant, dominant),
            }
        )

    items.sort(key=lambda x: (-x["avg_score"], -x["count"]))
    total_activity_records = sum(item["count"] for item in items)
    sufficient = total_activity_records >= 3 and len(items) >= 2
    return items[:10], sufficient


def compute_intensity_buckets(docs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    low = sum(1 for d in docs if 1 <= d["intensity"] <= 3)
    moderate = sum(1 for d in docs if 4 <= d["intensity"] <= 6)
    high = sum(1 for d in docs if 7 <= d["intensity"] <= 10)
    return [
        {"range": "Low (1–3)", "count": low, "color": "#83BDF2"},
        {"range": "Moderate (4–6)", "count": moderate, "color": "#8B7CF6"},
        {"range": "High (7–10)", "count": high, "color": "#8ED6B5"},
    ]


async def get_overview(
    db: Any,
    user_id: ObjectId,
    *,
    start_date: date | None = None,
    end_date: date | None = None,
) -> dict[str, Any]:
    docs = await _fetch_user_moods(db, user_id, start_date=start_date, end_date=end_date)
    all_moods_for_streak = await _fetch_user_moods(db, user_id)

    journal_query: dict[str, Any] = {"user_id": user_id}
    start_dt, end_dt = parse_date_bounds(start_date, end_date)
    if start_dt or end_dt:
        dt_filter: dict[str, Any] = {}
        if start_dt:
            dt_filter["$gte"] = start_dt
        if end_dt:
            dt_filter["$lt"] = end_dt
        journal_query["created_at"] = dt_filter
    total_journals = await db["journals"].count_documents(journal_query)

    logged_dates = {ensure_utc(d["recorded_at"]).date() for d in all_moods_for_streak}
    current_streak, longest_streak = calculate_streaks(logged_dates)

    if not docs:
        return {
            "total_moods": 0,
            "total_journals": total_journals,
            "avg_mood_score": None,
            "avg_intensity": None,
            "avg_sleep_quality": None,
            "avg_stress_level": None,
            "most_frequent_mood": None,
            "most_frequent_mood_label": None,
            "current_streak": current_streak,
            "longest_streak": longest_streak,
            "date_range_start": start_date.isoformat() if start_date else None,
            "date_range_end": end_date.isoformat() if end_date else None,
        }

    avg_score = round(sum(MOOD_SCORES.get(d["mood"], 3) for d in docs) / len(docs), 2)
    avg_intensity = round(sum(d["intensity"] for d in docs) / len(docs), 2)
    sleeps = [d["sleep_quality"] for d in docs if d.get("sleep_quality") is not None]
    stresses = [d["stress_level"] for d in docs if d.get("stress_level") is not None]
    most_common_mood = Counter(d["mood"] for d in docs).most_common(1)[0][0]

    return {
        "total_moods": len(docs),
        "total_journals": total_journals,
        "avg_mood_score": avg_score,
        "avg_intensity": avg_intensity,
        "avg_sleep_quality": round(sum(sleeps) / len(sleeps), 2) if sleeps else None,
        "avg_stress_level": round(sum(stresses) / len(stresses), 2) if stresses else None,
        "most_frequent_mood": most_common_mood,
        "most_frequent_mood_label": MOOD_LABELS.get(most_common_mood, most_common_mood),
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "date_range_start": start_date.isoformat() if start_date else None,
        "date_range_end": end_date.isoformat() if end_date else None,
    }


async def get_distribution(
    db: Any,
    user_id: ObjectId,
    *,
    start_date: date | None = None,
    end_date: date | None = None,
) -> dict[str, Any]:
    docs = await _fetch_user_moods(db, user_id, start_date=start_date, end_date=end_date)
    return {"total": len(docs), "items": compute_distribution(docs)}


async def get_trends_by_granularity(
    db: Any,
    user_id: ObjectId,
    granularity: str,
    *,
    start_date: date | None = None,
    end_date: date | None = None,
) -> dict[str, Any]:
    docs = await _fetch_user_moods(db, user_id, start_date=start_date, end_date=end_date)
    if granularity == "daily":
        points = compute_daily_trends(docs)
    elif granularity == "weekly":
        points = compute_weekly_trends(docs)
    else:
        points = compute_monthly_trends(docs)
    return {"granularity": granularity, "points": points}


async def get_full_trends(
    db: Any,
    user_id: ObjectId,
    *,
    start_date: date | None = None,
    end_date: date | None = None,
) -> dict[str, Any]:
    docs = await _fetch_user_moods(db, user_id, start_date=start_date, end_date=end_date)
    activity_items, sufficient = compute_activity_correlations(docs)
    return {
        "daily": compute_daily_trends(docs),
        "weekly": compute_weekly_trends(docs),
        "monthly": compute_monthly_trends(docs),
        "top_emotions": compute_top_emotions(docs),
        "by_day_of_week": compute_day_of_week(docs),
        "activity_correlations": activity_items,
        "has_sufficient_activity_data": sufficient,
        "intensity_buckets": compute_intensity_buckets(docs),
    }


def get_default_date_window(days: int = 30) -> tuple[date, date]:
    today = date.today()
    return today - timedelta(days=days - 1), today
