"""User profile, preferences, password change, export, and account deletion tests."""

import pytest
from httpx import AsyncClient

from tests.conftest import register_and_get_headers


@pytest.mark.asyncio
async def test_profile_export_change_password_and_delete(client: AsyncClient):
    headers, _ = await register_and_get_headers(
        client, name="Priya Nair", email="priya@example.com", password="Password123"
    )

    # Update profile & preferences
    upd = await client.put(
        "/api/users/profile",
        headers=headers,
        json={
            "name": "Priya K. Nair",
            "preferences": {
                "daily_reminder_enabled": False,
                "private_journal_lock": True,
                "daily_reminder_time": "21:30",
            },
        },
    )
    assert upd.status_code == 200
    assert upd.json()["name"] == "Priya K. Nair"
    assert upd.json()["preferences"]["private_journal_lock"] is True
    assert upd.json()["preferences"]["daily_reminder_time"] == "21:30"

    # Record data for export
    await client.post(
        "/api/moods/", headers=headers, json={"mood": "calm", "intensity": 6}
    )
    await client.post(
        "/api/journals/",
        headers=headers,
        json={"title": "My export note", "content": "Checking export works."},
    )

    export = await client.get("/api/users/export", headers=headers)
    assert export.status_code == 200
    exp_data = export.json()
    assert exp_data["mood_count"] == 1
    assert exp_data["journal_count"] == 1
    assert "hashed_password" not in exp_data["user"]

    # Change password
    wrong_pw = await client.put(
        "/api/users/change-password",
        headers=headers,
        json={"current_password": "WrongPassword1", "new_password": "NewPassword9"},
    )
    assert wrong_pw.status_code == 401

    chg = await client.put(
        "/api/users/change-password",
        headers=headers,
        json={"current_password": "Password123", "new_password": "NewPassword9"},
    )
    assert chg.status_code == 200

    # Delete account removes user + records
    bad_del = await client.request(
        "DELETE",
        "/api/users/account",
        headers=headers,
        json={"password": "Password123", "confirm_text": "DELETE"},
    )
    assert bad_del.status_code == 401

    good_del = await client.request(
        "DELETE",
        "/api/users/account",
        headers=headers,
        json={"password": "NewPassword9", "confirm_text": "DELETE"},
    )
    assert good_del.status_code == 200

    # Subsequent /me fails because user is gone
    assert (await client.get("/api/auth/me", headers=headers)).status_code == 401
