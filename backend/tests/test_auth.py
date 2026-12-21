"""Authentication, token rotation, password reset, and rate limiting tests."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register_login_me_flow(client: AsyncClient):
    res = await client.post(
        "/api/auth/register",
        json={
            "name": "Maya Patel",
            "email": "maya@example.com",
            "password": "Password123",
            "client_type": "web",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["user"]["email"] == "maya@example.com"
    assert "hashed_password" not in data["user"]

    # Duplicate email returns 409
    dup = await client.post(
        "/api/auth/register",
        json={
            "name": "Maya Duplicate",
            "email": "MAYA@example.com",
            "password": "Password123",
        },
    )
    assert dup.status_code == 409
    assert dup.json()["error"]["code"] == "EMAIL_ALREADY_EXISTS"

    # Login succeeds
    login = await client.post(
        "/api/auth/login",
        json={"email": "maya@example.com", "password": "Password123"},
    )
    assert login.status_code == 200
    access = login.json()["access_token"]

    me = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {access}"})
    assert me.status_code == 200
    assert me.json()["name"] == "Maya Patel"


@pytest.mark.asyncio
async def test_invalid_credentials_and_unauthenticated_access(client: AsyncClient):
    await client.post(
        "/api/auth/register",
        json={"name": "Alex", "email": "alex@example.com", "password": "Password123"},
    )

    wrong = await client.post(
        "/api/auth/login",
        json={"email": "alex@example.com", "password": "WrongPassword9"},
    )
    assert wrong.status_code == 401
    assert wrong.json()["error"]["code"] == "INVALID_CREDENTIALS"

    no_token = await client.get("/api/auth/me")
    assert no_token.status_code == 401


@pytest.mark.asyncio
async def test_mobile_refresh_rotation_reuse_detection_and_logout(client: AsyncClient):
    reg = await client.post(
        "/api/auth/register",
        json={
            "name": "Mobile User",
            "email": "mobile@example.com",
            "password": "Password123",
            "client_type": "mobile",
        },
    )
    assert reg.status_code == 201
    old_refresh = reg.json()["refresh_token"]

    # Mobile sends refresh_token in JSON body
    refreshed = await client.post("/api/auth/refresh", json={"refresh_token": old_refresh})
    assert refreshed.status_code == 200
    new_refresh = refreshed.json()["refresh_token"]
    assert new_refresh != old_refresh

    # Reusing revoked token must fail and revoke active tokens
    reused = await client.post("/api/auth/refresh", json={"refresh_token": old_refresh})
    assert reused.status_code == 401
    assert reused.json()["error"]["code"] == "TOKEN_REUSE_DETECTED"

    # Active token should now also be revoked due to reuse detection
    after_reuse = await client.post("/api/auth/refresh", json={"refresh_token": new_refresh})
    assert after_reuse.status_code == 401

    # Fresh login + logout revokes refresh token
    login = await client.post(
        "/api/auth/login",
        json={"email": "mobile@example.com", "password": "Password123", "client_type": "mobile"},
    )
    rt = login.json()["refresh_token"]
    out = await client.post("/api/auth/logout", json={"refresh_token": rt})
    assert out.status_code == 200

    post_logout = await client.post("/api/auth/refresh", json={"refresh_token": rt})
    assert post_logout.status_code == 401


@pytest.mark.asyncio
async def test_forgot_and_reset_password_flow(client: AsyncClient):
    await client.post(
        "/api/auth/register",
        json={"name": "Reset User", "email": "reset@example.com", "password": "OldPassword1"},
    )

    # Unknown email still returns generic 200 with no token preview
    unknown = await client.post(
        "/api/auth/forgot-password",
        json={"email": "nobody@example.com"},
    )
    assert unknown.status_code == 200
    assert unknown.json()["reset_token_preview"] is None

    forgot = await client.post(
        "/api/auth/forgot-password",
        json={"email": "reset@example.com"},
    )
    assert forgot.status_code == 200
    token = forgot.json()["reset_token_preview"]
    assert token is not None

    reset = await client.post(
        "/api/auth/reset-password",
        json={"token": token, "new_password": "NewPassword9"},
    )
    assert reset.status_code == 200

    # Token is single-use
    reuse = await client.post(
        "/api/auth/reset-password",
        json={"token": token, "new_password": "AnotherPassword9"},
    )
    assert reuse.status_code == 400

    old_login = await client.post(
        "/api/auth/login",
        json={"email": "reset@example.com", "password": "OldPassword1"},
    )
    assert old_login.status_code == 401

    new_login = await client.post(
        "/api/auth/login",
        json={"email": "reset@example.com", "password": "NewPassword9"},
    )
    assert new_login.status_code == 200
