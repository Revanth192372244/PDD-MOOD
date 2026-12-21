"""Personal journal CRUD, mood linking, and strict privacy isolation tests."""

import pytest
from httpx import AsyncClient

from tests.conftest import register_and_get_headers


@pytest.mark.asyncio
async def test_journal_crud_and_linking(client: AsyncClient):
    headers_a, _ = await register_and_get_headers(
        client, name="Journal Owner", email="jowner@example.com"
    )
    headers_b, _ = await register_and_get_headers(
        client, name="Other User", email="jother@example.com"
    )

    mood_res = await client.post(
        "/api/moods/",
        headers=headers_a,
        json={"mood": "happy", "intensity": 8, "notes": "Great walk"},
    )
    mood_id = mood_res.json()["id"]

    # Bob cannot link a journal to Alice's mood
    bad_link = await client.post(
        "/api/journals/",
        headers=headers_b,
        json={"title": "Sneaky", "content": "Trying to link", "mood_id": mood_id},
    )
    assert bad_link.status_code == 400
    assert bad_link.json()["error"]["code"] == "INVALID_LINKED_MOOD"

    # Alice creates linked journal
    created = await client.post(
        "/api/journals/",
        headers=headers_a,
        json={
            "title": "Evening Reflection",
            "content": "Taking a walk outside cleared my mind completely.",
            "emotion_tags": ["Grateful", "Peaceful"],
            "mood_id": mood_id,
        },
    )
    assert created.status_code == 201
    journal = created.json()
    assert journal["linked_mood"]["id"] == mood_id
    assert journal["linked_mood"]["mood_label"] == "Happy"

    # Bob cannot see or modify Alice's private journal
    assert (await client.get(f"/api/journals/{journal['id']}", headers=headers_b)).status_code == 404
    assert (
        await client.put(
            f"/api/journals/{journal['id']}", headers=headers_b, json={"title": "Hacked"}
        )
    ).status_code == 404
    assert (await client.delete(f"/api/journals/{journal['id']}", headers=headers_b)).status_code == 404
    assert (await client.get("/api/journals/", headers=headers_b)).json()["total"] == 0

    # Update & search
    upd = await client.put(
        f"/api/journals/{journal['id']}",
        headers=headers_a,
        json={"title": "Updated Evening Reflection"},
    )
    assert upd.status_code == 200
    assert upd.json()["title"] == "Updated Evening Reflection"

    found = await client.get("/api/journals/?search=cleared", headers=headers_a)
    assert found.status_code == 200
    assert found.json()["total"] == 1

    # Deleting linked mood cleanly detaches it without deleting the journal
    await client.delete(f"/api/moods/{mood_id}", headers=headers_a)
    after_mood_del = await client.get(f"/api/journals/{journal['id']}", headers=headers_a)
    assert after_mood_del.status_code == 200
    assert after_mood_del.json()["mood_id"] is None
    assert after_mood_del.json()["linked_mood"] is None

    # Delete journal
    assert (await client.delete(f"/api/journals/{journal['id']}", headers=headers_a)).status_code == 200
    assert (await client.get("/api/journals/", headers=headers_a)).json()["total"] == 0
