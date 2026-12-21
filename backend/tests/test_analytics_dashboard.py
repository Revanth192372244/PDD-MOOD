"""Analytics calculation accuracy, dashboard endpoints, and privacy guarantees."""

from datetime import datetime, timedelta, timezone

import pytest
from httpx import AsyncClient

from tests.conftest import register_and_get_headers


@pytest.mark.asyncio
async def test_analytics_and_dashboard_calculations(client: AsyncClient):
    headers_a, _ = await register_and_get_headers(
        client, name="Analyst", email="analyst@example.com"
    )
    headers_b, _ = await register_and_get_headers(
        client, name="Stranger", email="stranger@example.com"
    )

    now = datetime.now(timezone.utc)
    entries = [
        ("very_happy", 9, 9, 2, ["Exercise", "Nature"], ["Grateful", "Energized"], 0),
        ("happy", 7, 8, 3, ["Exercise", "Reading"], ["Grateful"], 1),
        ("calm", 6, 7, 4, ["Meditation"], ["Peaceful"], 2),
        ("stressed", 8, 4, 8, ["Work"], ["Overwhelmed"], 3),
    ]
    for mood, intensity, sleep, stress, acts, tags, days_ago in entries:
        res = await client.post(
            "/api/moods/",
            headers=headers_a,
            json={
                "mood": mood,
                "intensity": intensity,
                "sleep_quality": sleep,
                "stress_level": stress,
                "activities": acts,
                "emotion_tags": tags,
                "recorded_at": (now - timedelta(days=days_ago)).isoformat(),
            },
        )
        assert res.status_code == 201

    # Add a private journal entry — must NEVER appear in analytics responses
    secret_phrase = "SUPER_PRIVATE_JOURNAL_SENTINEL_TEXT"
    await client.post(
        "/api/journals/",
        headers=headers_a,
        json={"title": "Private note", "content": secret_phrase},
    )

    # Stranger sees zero entries
    b_overview = await client.get("/api/analytics/overview", headers=headers_b)
    assert b_overview.status_code == 200
    assert b_overview.json()["total_moods"] == 0
    assert b_overview.json()["total_journals"] == 0

    # Analyst overview
    overview_res = await client.get("/api/analytics/overview", headers=headers_a)
    assert overview_res.status_code == 200
    overview = overview_res.json()
    assert overview["total_moods"] == 4
    assert overview["total_journals"] == 1
    assert overview["current_streak"] == 4
    assert overview["longest_streak"] == 4
    # Scores: very_happy(5) + happy(4) + calm(4) + stressed(2) = 15 / 4 = 3.75
    assert overview["avg_mood_score"] == 3.75
    assert overview["avg_intensity"] == 7.5
    assert overview["avg_sleep_quality"] == 7.0
    assert overview["avg_stress_level"] == 4.25

    # Distribution sums to 4
    dist = await client.get("/api/analytics/mood-distribution", headers=headers_a)
    assert dist.status_code == 200
    assert dist.json()["total"] == 4
    assert sum(item["count"] for item in dist.json()["items"]) == 4

    # Full trends & privacy check
    trends_res = await client.get("/api/analytics/trends", headers=headers_a)
    assert trends_res.status_code == 200
    assert secret_phrase not in trends_res.text
    trends = trends_res.json()
    assert len(trends["daily"]) == 4
    assert trends["has_sufficient_activity_data"] is True
    assert trends["top_emotions"][0]["tag"] == "Grateful"
    assert trends["top_emotions"][0]["count"] == 2

    # Granularity endpoints
    assert (await client.get("/api/analytics/daily", headers=headers_a)).status_code == 200
    assert (await client.get("/api/analytics/weekly", headers=headers_a)).status_code == 200
    assert (await client.get("/api/analytics/monthly", headers=headers_a)).status_code == 200

    # Dashboard endpoints
    summary = (await client.get("/api/dashboard/summary", headers=headers_a)).json()
    assert summary["today_mood_count"] == 1
    assert summary["current_streak"] == 4
    assert summary["total_journals"] == 1

    insights = (await client.get("/api/dashboard/insights", headers=headers_a)).json()
    assert insights["based_on_entries"] == 4
    assert len(insights["insights"]) >= 2
    assert secret_phrase not in str(insights)

    recent_m = (await client.get("/api/dashboard/recent-moods?limit=2", headers=headers_a)).json()
    assert len(recent_m) == 2

    recent_j = (await client.get("/api/dashboard/recent-journals?limit=2", headers=headers_a)).json()
    assert len(recent_j) == 1
