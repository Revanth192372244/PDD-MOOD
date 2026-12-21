"""Mood CRUD, filtering, duplicate guard, and cross-user isolation tests."""

from datetime import datetime, timedelta, timezone

import pytest
from httpx import AsyncClient

from tests.conftest import register_and_get_headers


@pytest.mark.asyncio
async def test_mood_crud_and_filters(client: AsyncClient):
    headers, _ = await register_and_get_headers(
        client, name="Mood Tester", email="mood@example.com"
    )

    now = datetime.now(timezone.utc)
    yesterday = now - timedelta(days=1)

    # Create first mood
    c1 = await client.post(
        "/api/moods/",
        headers=headers,
        json={
            "mood": "calm",
            "intensity": 7,
            "notes": "Morning meditation helped me feel grounded",
            "emotion_tags": ["Peaceful", "Grateful"],
            "activities": ["Meditation", "Walking"],
            "sleep_quality": 8,
            "stress_level": 3,
            "recorded_at": now.isoformat(),
        },
    )
    assert c1.status_code == 201
    m1 = c1.json()
    assert m1["mood_label"] == "Calm"
    assert m1["mood_score"] == 4
    assert m1["duplicate_today_count"] == 0

    # Prevent duplicate daily entry when allow_multiple_today=False
    blocked = await client.post(
        "/api/moods/",
        headers=headers,
        json={
            "mood": "happy",
            "intensity": 6,
            "recorded_at": now.isoformat(),
            "allow_multiple_today": False,
        },
    )
    assert blocked.status_code == 409
    assert blocked.json()["error"]["code"] == "DUPLICATE_DAILY_MOOD"

    # Allow multiple daily entries when enabled (default) and return warning
    c2 = await client.post(
        "/api/moods/",
        headers=headers,
        json={
            "mood": "excited",
            "intensity": 9,
            "notes": "Finished milestone!",
            "activities": ["Work"],
            "recorded_at": now.isoformat(),
        },
    )
    assert c2.status_code == 201
    assert c2.json()["duplicate_today_count"] == 1
    assert c2.json()["warning"] is not None

    # Create yesterday entry
    c3 = await client.post(
        "/api/moods/",
        headers=headers,
        json={
            "mood": "stressed",
            "intensity": 8,
            "notes": "Tight deadline",
            "activities": ["Work"],
            "recorded_at": yesterday.isoformat(),
        },
    )
    assert c3.status_code == 201

    # Today endpoint
    today = await client.get("/api/moods/today", headers=headers)
    assert today.status_code == 200
    assert today.json()["count"] == 2

    # Search filter
    searched = await client.get("/api/moods/history?search=meditation", headers=headers)
    assert searched.status_code == 200
    assert searched.json()["total"] == 1
    assert searched.json()["items"][0]["id"] == m1["id"]

    # Date filter (today only)
    today_iso = now.date().isoformat()
    by_date = await client.get(
        f"/api/moods/?start_date={today_iso}&end_date={today_iso}", headers=headers
    )
    assert by_date.status_code == 200
    assert by_date.json()["total"] == 2

    # Update
    upd = await client.put(
        f"/api/moods/{m1['id']}",
        headers=headers,
        json={"intensity": 8, "notes": "Updated grounded note"},
    )
    assert upd.status_code == 200
    assert upd.json()["intensity"] == 8
    assert upd.json()["notes"] == "Updated grounded note"

    # Delete
    deleted = await client.delete(f"/api/moods/{m1['id']}", headers=headers)
    assert deleted.status_code == 200

    missing = await client.get(f"/api/moods/{m1['id']}", headers=headers)
    assert missing.status_code == 404


@pytest.mark.asyncio
async def test_mood_data_isolation_between_users(client: AsyncClient):
    headers_a, _ = await register_and_get_headers(
        client, name="Alice", email="alice@example.com"
    )
    headers_b, _ = await register_and_get_headers(
        client, name="Bob", email="bob@example.com"
    )

    created = await client.post(
        "/api/moods/",
        headers=headers_a,
        json={"mood": "sad", "intensity": 7, "notes": "Alice private feeling"},
    )
    assert created.status_code == 201
    mood_id = created.json()["id"]

    # Bob cannot read, update, delete, or list Alice's entry
    assert (await client.get(f"/api/moods/{mood_id}", headers=headers_b)).status_code == 404
    assert (
        await client.put(f"/api/moods/{mood_id}", headers=headers_b, json={"intensity": 1})
    ).status_code == 404
    assert (await client.delete(f"/api/moods/{mood_id}", headers=headers_b)).status_code == 404
    assert (await client.get("/api/moods/", headers=headers_b)).json()["total"] == 0
