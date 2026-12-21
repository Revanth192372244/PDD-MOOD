"""Health endpoint, metadata, rate limiting, and invalid ObjectId handling tests."""

import pytest
from httpx import AsyncClient

from app.core.config import get_settings
from app.core.rate_limit import rate_limiter


@pytest.mark.asyncio
async def test_health_and_meta_endpoints(client: AsyncClient):
    health = await client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.json()["database"] == "connected"
    assert health.headers.get("x-content-type-options") == "nosniff"
    assert health.headers.get("x-frame-options") == "DENY"

    meta = await client.get("/api/meta/mood-options")
    assert meta.status_code == 200
    mood_keys = [m["key"] for m in meta.json()["moods"]]
    for expected in (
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
    ):
        assert expected in mood_keys


@pytest.mark.asyncio
async def test_invalid_object_id_and_auth_rate_limiting(client: AsyncClient):
    reg = await client.post(
        "/api/auth/register",
        json={"name": "Sec User", "email": "sec@example.com", "password": "Password123"},
    )
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    bad_id = await client.get("/api/moods/not-a-valid-object-id", headers=headers)
    assert bad_id.status_code == 400
    assert bad_id.json()["error"]["code"] == "INVALID_ID"

    # Rate limit login attempts
    rate_limiter.reset()
    limit = get_settings().auth_rate_limit_per_minute
    statuses = []
    for _ in range(limit + 2):
        r = await client.post(
            "/api/auth/login",
            json={"email": "sec@example.com", "password": "WrongPassword1"},
        )
        statuses.append(r.status_code)
    assert 429 in statuses
