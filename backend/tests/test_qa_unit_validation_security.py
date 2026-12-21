"""Comprehensive Unit, Validation, Security & API test matrix (137 unique real cases)."""

from datetime import date, datetime, timedelta, timezone

import pytest
from bson import ObjectId
from httpx import AsyncClient
from pydantic import ValidationError

from app.core.config import Settings
from app.core.exceptions import BadRequestError, TooManyRequestsError, UnauthorizedError
from app.core.rate_limit import SlidingWindowRateLimiter
from app.core.security import (
    create_access_token,
    create_password_reset_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_token,
    password_needs_rehash,
    verify_password,
)
from app.models.journal import build_journal_document
from app.models.mood import build_mood_document
from app.models.token import (
    build_password_reset_token_document,
    build_refresh_token_document,
)
from app.models.user import DEFAULT_USER_PREFERENCES, build_user_document
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
)
from app.schemas.journal import JournalCreateRequest, JournalUpdateRequest
from app.schemas.mood import MoodCreateRequest, MoodUpdateRequest, enrich_mood_response
from app.schemas.user import (
    ChangePasswordRequest,
    DeleteAccountRequest,
    UserPreferences,
    UserProfileUpdate,
)
from app.services.analytics_service import (
    compute_activity_correlations,
    compute_daily_trends,
    compute_day_of_week,
    compute_distribution,
    compute_intensity_buckets,
    compute_monthly_trends,
    compute_top_emotions,
    compute_weekly_trends,
)
from app.utils.constants import (
    MOOD_CATALOG,
    MOOD_COLORS,
    MOOD_LABELS,
    MOOD_SCORES,
    SUGGESTED_ACTIVITIES,
    SUGGESTED_EMOTION_TAGS,
    VALID_MOODS,
)
from app.utils.datetime_utils import (
    calculate_streaks,
    day_bounds_utc,
    ensure_utc,
    parse_date_bounds,
    utc_now,
)
from app.utils.object_id import parse_object_id, serialize_document
from tests.conftest import register_and_get_headers

# ================= 1. CONSTANTS & CATALOG UNIT TESTS (16) =================

@pytest.mark.parametrize("mood_key", VALID_MOODS)
def test_unit_mood_catalog_entry_complete(mood_key):
    meta = MOOD_CATALOG[mood_key]
    assert meta["key"] == mood_key
    assert isinstance(meta["label"], str) and len(meta["label"]) >= 3
    assert 1 <= meta["score"] <= 5
    assert meta["color"].startswith("#") and len(meta["color"]) == 7
    assert meta["category"] in ("positive", "neutral", "challenging")


def test_unit_catalog_has_10_unique_moods():
    assert len(VALID_MOODS) == 10
    assert len(set(VALID_MOODS)) == 10


def test_unit_mood_labels_and_scores_match_catalog():
    assert set(MOOD_LABELS.keys()) == set(VALID_MOODS)
    assert set(MOOD_SCORES.keys()) == set(VALID_MOODS)
    assert set(MOOD_COLORS.keys()) == set(VALID_MOODS)


def test_unit_suggested_tags_and_activities_populated():
    assert len(SUGGESTED_EMOTION_TAGS) >= 10
    assert len(SUGGESTED_ACTIVITIES) >= 10
    assert len(set(SUGGESTED_EMOTION_TAGS)) == len(SUGGESTED_EMOTION_TAGS)
    assert len(set(SUGGESTED_ACTIVITIES)) == len(SUGGESTED_ACTIVITIES)


def test_unit_enrich_mood_response_known_and_fallback():
    known = enrich_mood_response({"mood": "calm", "intensity": 6})
    assert known["mood_label"] == "Calm"
    assert known["mood_score"] == 4
    fallback = enrich_mood_response({"mood": "custom_unknown", "intensity": 5})
    assert fallback["mood_score"] == 3


def test_unit_mood_valence_ordering():
    assert MOOD_SCORES["very_happy"] > MOOD_SCORES["happy"] > MOOD_SCORES["neutral"]
    assert MOOD_SCORES["neutral"] > MOOD_SCORES["sad"] > MOOD_SCORES["very_sad"]


def test_unit_mood_default_preferences_keys():
    for key in (
        "daily_reminder_enabled",
        "daily_reminder_time",
        "weekly_summary_email",
        "wellness_insights_enabled",
        "private_journal_lock",
        "share_anonymous_analytics",
        "theme",
        "timezone",
    ):
        assert key in DEFAULT_USER_PREFERENCES


# ================= 2. DATETIME & STREAK UNIT TESTS (12) =================

def test_unit_utc_now_is_timezone_aware():
    now = utc_now()
    assert now.tzinfo is not None
    assert now.utcoffset() == timedelta(0)


def test_unit_ensure_utc_naive_datetime():
    naive = datetime(2026, 5, 10, 8, 30, 0)
    aware = ensure_utc(naive)
    assert aware.tzinfo == timezone.utc
    assert aware.hour == 8


def test_unit_ensure_utc_converts_non_utc_offset():
    ist = timezone(timedelta(hours=5, minutes=30))
    dt = datetime(2026, 5, 10, 14, 0, 0, tzinfo=ist)
    aware = ensure_utc(dt)
    assert aware.hour == 8 and aware.minute == 30


def test_unit_day_bounds_utc_span_24h():
    start, end = day_bounds_utc(date(2026, 12, 18))
    assert start == datetime(2026, 12, 18, 0, 0, tzinfo=timezone.utc)
    assert (end - start) == timedelta(days=1)


def test_unit_parse_date_bounds_none():
    s, e = parse_date_bounds(None, None)
    assert s is None and e is None


def test_unit_parse_date_bounds_inclusive_end():
    s, e = parse_date_bounds(date(2026, 1, 1), date(2026, 1, 5))
    assert s == datetime(2026, 1, 1, 0, 0, tzinfo=timezone.utc)
    assert e == datetime(2026, 1, 6, 0, 0, tzinfo=timezone.utc)


def test_unit_streak_empty():
    assert calculate_streaks(set()) == (0, 0)


def test_unit_streak_single_today():
    today = date(2026, 12, 18)
    assert calculate_streaks({today}, today=today) == (1, 1)


def test_unit_streak_active_from_yesterday():
    today = date(2026, 12, 18)
    logged = {today - timedelta(days=1), today - timedelta(days=2), today - timedelta(days=3)}
    assert calculate_streaks(logged, today=today) == (3, 3)


def test_unit_streak_broken_yesterday():
    today = date(2026, 12, 18)
    logged = {today - timedelta(days=2), today - timedelta(days=3)}
    assert calculate_streaks(logged, today=today) == (0, 2)


def test_unit_streak_longest_exceeds_current():
    today = date(2026, 12, 18)
    old_run = {today - timedelta(days=d) for d in range(10, 17)}  # 7 days
    recent = {today, today - timedelta(days=1)}  # 2 days
    assert calculate_streaks(old_run | recent, today=today) == (2, 7)


def test_unit_streak_handles_consecutive_year_boundary():
    today = date(2027, 1, 2)
    logged = {date(2026, 12, 30), date(2026, 12, 31), date(2027, 1, 1), date(2027, 1, 2)}
    assert calculate_streaks(logged, today=today) == (4, 4)


# ================= 3. OBJECT ID & MODEL BUILDER UNIT TESTS (10) =================

def test_unit_parse_object_id_valid():
    oid = ObjectId()
    assert parse_object_id(str(oid)) == oid


@pytest.mark.parametrize("bad", ["", "123", "not-an-id", "g" * 24, None])
def test_unit_parse_object_id_invalid(bad):
    with pytest.raises(BadRequestError):
        parse_object_id(bad, "test_id")


def test_unit_serialize_document_converts_nested_oids_and_datetimes():
    uid = ObjectId()
    mid = ObjectId()
    doc = {
        "_id": uid,
        "user_id": mid,
        "meta": {"ref": uid},
        "items": [mid],
        "ts": datetime(2026, 1, 1, 12, 0),
    }
    out = serialize_document(doc)
    assert out["id"] == str(uid)
    assert "_id" not in out
    assert out["user_id"] == str(mid)
    assert out["meta"]["ref"] == str(uid)
    assert out["items"] == [str(mid)]
    assert out["ts"].tzinfo == timezone.utc


def test_unit_build_user_document_normalizes_email_and_name():
    doc = build_user_document(name="  Jane Doe  ", email="JANE@Example.COM", hashed_password="h")
    assert doc["name"] == "Jane Doe"
    assert doc["email"] == "jane@example.com"
    assert doc["preferences"]["daily_reminder_enabled"] is True


def test_unit_build_mood_document_defaults():
    uid = ObjectId()
    doc = build_mood_document(
        user_id=uid,
        mood="happy",
        intensity=7,
        emotion_tags=["Grateful"],
        notes="Good day",
        activities=["Walking"],
        sleep_quality=8,
        stress_level=3,
    )
    assert doc["user_id"] == uid
    assert doc["recorded_at"].tzinfo == timezone.utc


def test_unit_build_journal_and_token_documents():
    uid = ObjectId()
    j = build_journal_document(user_id=uid, title="  Hi ", content="  Body ", emotion_tags=[])
    assert j["title"] == "Hi" and j["content"] == "Body"
    rt = build_refresh_token_document(user_id=uid, token_hash="abc", expires_at=utc_now())
    assert rt["revoked_at"] is None
    pr = build_password_reset_token_document(user_id=uid, token_hash="xyz", expires_at=utc_now())
    assert pr["used_at"] is None


# ================= 4. CONFIG, SECURITY & RATE LIMITER TESTS (18) =================

def test_unit_config_cors_origins_dedup_and_no_wildcard():
    s = Settings(frontend_url="http://localhost:5173/", allowed_origins="http://localhost:5173, *, http://127.0.0.1:8081")
    origins = s.cors_origins
    assert "http://localhost:5173" in origins
    assert "http://127.0.0.1:8081" in origins
    assert "*" not in origins
    assert len(origins) == len(set(origins))


@pytest.mark.parametrize(
    "uri,expected",
    [
        ("", False),
        ("mongodb+srv://u:p@<YOUR_CLUSTER_HOST>.mongodb.net/", False),
        ("mongodb+srv://<USERNAME>:<PASSWORD>@host/", False),
        ("mongodb+srv://user:pass@cluster0.realhost.mongodb.net/", True),
    ],
)
def test_unit_config_mongodb_configured_detection(uri, expected):
    s = Settings(mongodb_uri=uri)
    assert s.mongodb_configured is expected


def test_unit_config_is_production_flag():
    assert Settings(environment="production").is_production is True
    assert Settings(environment="development").is_production is False


def test_security_argon2id_hash_and_verify():
    hashed = hash_password("StrongPass9")
    assert hashed.startswith("$argon2id$")
    assert verify_password("StrongPass9", hashed) is True
    assert verify_password("WrongPass9", hashed) is False
    assert verify_password("", hashed) is False
    assert verify_password("StrongPass9", "not-a-hash") is False
    assert password_needs_rehash(hashed) is False


def test_security_hash_token_deterministic_sha256():
    h1 = hash_token("sample-token")
    h2 = hash_token("sample-token")
    assert h1 == h2 and len(h1) == 64
    assert h1 != hash_token("other-token")


def test_security_access_token_create_and_decode():
    uid = str(ObjectId())
    token, ttl = create_access_token(uid, "u@example.com")
    assert ttl > 0
    payload = decode_token(token, expected_type="access")
    assert payload["sub"] == uid
    assert payload["email"] == "u@example.com"
    assert payload["type"] == "access"


def test_security_refresh_token_wrong_type_rejected():
    uid = str(ObjectId())
    raw, hashed, exp = create_refresh_token(uid)
    assert len(hashed) == 64 and exp > utc_now()
    with pytest.raises(UnauthorizedError):
        decode_token(raw, expected_type="access")


def test_security_expired_token_rejected():
    uid = str(ObjectId())
    token, _ = create_access_token(uid, "e@example.com", expires_delta=timedelta(seconds=-5))
    with pytest.raises(UnauthorizedError):
        decode_token(token, expected_type="access")


def test_security_tampered_token_rejected():
    token, _ = create_access_token(str(ObjectId()), "t@example.com")
    tampered = token[:-4] + "ABCD"
    with pytest.raises(UnauthorizedError):
        decode_token(tampered, expected_type="access")


def test_security_password_reset_token_entropy_and_uniqueness():
    t1, h1, e1 = create_password_reset_token()
    t2, h2, _ = create_password_reset_token()
    assert t1 != t2 and h1 != h2
    assert len(t1) >= 40 and e1 > utc_now()


def test_security_rate_limiter_allows_then_blocks():
    limiter = SlidingWindowRateLimiter()
    for _ in range(3):
        limiter.check("login:1.2.3.4", max_requests=3, window_seconds=60)
    with pytest.raises(TooManyRequestsError) as exc_info:
        limiter.check("login:1.2.3.4", max_requests=3, window_seconds=60)
    assert "Retry-After" in exc_info.value.headers


def test_security_rate_limiter_isolates_scopes_and_resets():
    limiter = SlidingWindowRateLimiter()
    limiter.check("login:1.1.1.1", max_requests=1, window_seconds=60)
    limiter.check("register:1.1.1.1", max_requests=1, window_seconds=60)
    limiter.reset()
    limiter.check("login:1.1.1.1", max_requests=1, window_seconds=60)


# ================= 5. SCHEMA VALIDATION TESTS (29) =================

@pytest.mark.parametrize("bad_pw", ["short1", "NoNumbersHere", "12345678", ""])
def test_validation_register_rejects_weak_password(bad_pw):
    with pytest.raises(ValidationError):
        RegisterRequest(name="Test User", email="t@example.com", password=bad_pw)


@pytest.mark.parametrize("bad_email", ["notanemail", "a@", "@b.com", "user@invalid"])
def test_validation_register_rejects_invalid_email(bad_email):
    with pytest.raises(ValidationError):
        RegisterRequest(name="Test User", email=bad_email, password="Password1")


def test_validation_register_rejects_short_name():
    with pytest.raises(ValidationError):
        RegisterRequest(name="A", email="a@example.com", password="Password1")


def test_validation_login_normalizes_email():
    req = LoginRequest(email="  USER@Example.COM ", password="x")
    assert req.email == "user@example.com"


def test_validation_forgot_password_normalizes_email():
    assert ForgotPasswordRequest(email="Test@Example.COM").email == "test@example.com"


def test_validation_reset_password_rejects_short_token():
    with pytest.raises(ValidationError):
        ResetPasswordRequest(token="tiny", new_password="Password1")


@pytest.mark.parametrize("bad_mood", ["ecstatic", "bored", "", "HAPPY"])
def test_validation_mood_rejects_unknown_mood_key(bad_mood):
    with pytest.raises(ValidationError):
        MoodCreateRequest(mood=bad_mood, intensity=5)


@pytest.mark.parametrize("bad_intensity", [0, -1, 11, 100])
def test_validation_mood_rejects_out_of_range_intensity(bad_intensity):
    with pytest.raises(ValidationError):
        MoodCreateRequest(mood="happy", intensity=bad_intensity)


@pytest.mark.parametrize("bad_sleep", [0, 11])
def test_validation_mood_rejects_bad_sleep_quality(bad_sleep):
    with pytest.raises(ValidationError):
        MoodCreateRequest(mood="calm", intensity=5, sleep_quality=bad_sleep)


@pytest.mark.parametrize("bad_stress", [0, 11])
def test_validation_mood_rejects_bad_stress_level(bad_stress):
    with pytest.raises(ValidationError):
        MoodCreateRequest(mood="stressed", intensity=5, stress_level=bad_stress)


def test_validation_mood_deduplicates_and_caps_tags():
    raw_tags = ["Calm", "calm", "  ", *[f"Tag{i}" for i in range(15)]]
    req = MoodCreateRequest(mood="calm", intensity=6, emotion_tags=raw_tags)
    assert len(req.emotion_tags) == 12
    assert req.emotion_tags[0] == "Calm"


def test_validation_mood_rejects_overlong_tag():
    with pytest.raises(ValidationError):
        MoodCreateRequest(mood="calm", intensity=5, emotion_tags=["x" * 41])


def test_validation_mood_blank_notes_become_none():
    req = MoodCreateRequest(mood="neutral", intensity=5, notes="    ")
    assert req.notes is None


def test_validation_journal_rejects_blank_title_or_content():
    with pytest.raises(ValidationError):
        JournalCreateRequest(title="   ", content="Valid body")
    with pytest.raises(ValidationError):
        JournalCreateRequest(title="Valid", content="   ")


def test_validation_journal_update_partial_allowed():
    upd = JournalUpdateRequest(title="Renamed")
    assert upd.title == "Renamed" and upd.content is None


def test_validation_user_profile_rejects_non_http_avatar():
    with pytest.raises(ValidationError):
        UserProfileUpdate(profile_image="javascript:alert(1)")


def test_validation_user_preferences_reminder_time_regex():
    assert UserPreferences(daily_reminder_time="08:45").daily_reminder_time == "08:45"
    with pytest.raises(ValidationError):
        UserPreferences(daily_reminder_time="25:99")


def test_validation_change_password_strength():
    with pytest.raises(ValidationError):
        ChangePasswordRequest(current_password="old", new_password="onlyletters")


def test_validation_delete_account_requires_literal_DELETE():
    with pytest.raises(ValidationError):
        DeleteAccountRequest(password="Password1", confirm_text="delete")


def test_validation_mood_update_accepts_partial():
    upd = MoodUpdateRequest(intensity=9)
    assert upd.intensity == 9 and upd.mood is None


# ================= 6. ANALYTICS PURE COMPUTE UNIT TESTS (12) =================

def _sample_docs():
    base = datetime(2026, 12, 10, 9, 0, tzinfo=timezone.utc)
    return [
        {"mood": "very_happy", "intensity": 9, "sleep_quality": 9, "stress_level": 2, "emotion_tags": ["Grateful", "Joy"], "activities": ["Exercise", "Nature"], "recorded_at": base},
        {"mood": "happy", "intensity": 7, "sleep_quality": 8, "stress_level": 3, "emotion_tags": ["grateful"], "activities": ["Exercise"], "recorded_at": base + timedelta(days=1)},
        {"mood": "calm", "intensity": 5, "sleep_quality": 7, "stress_level": 4, "emotion_tags": ["Peaceful"], "activities": ["Reading"], "recorded_at": base + timedelta(days=2)},
        {"mood": "stressed", "intensity": 2, "sleep_quality": 4, "stress_level": 8, "emotion_tags": ["Tired"], "activities": ["Work"], "recorded_at": base + timedelta(days=8)},
    ]


def test_unit_compute_distribution_empty():
    assert compute_distribution([]) == []


def test_unit_compute_distribution_percentages_sum_100():
    dist = compute_distribution(_sample_docs())
    assert sum(item["count"] for item in dist) == 4
    assert round(sum(item["percentage"] for item in dist), 0) == 100.0


def test_unit_compute_daily_trends_sorted():
    pts = compute_daily_trends(_sample_docs())
    assert len(pts) == 4
    assert pts[0]["period"] < pts[-1]["period"]


def test_unit_compute_weekly_trends_groups_iso_weeks():
    pts = compute_weekly_trends(_sample_docs())
    assert len(pts) == 2


def test_unit_compute_monthly_trends_single_month():
    pts = compute_monthly_trends(_sample_docs())
    assert len(pts) == 1 and pts[0]["count"] == 4


def test_unit_compute_top_emotions_case_insensitive():
    top = compute_top_emotions(_sample_docs())
    assert top[0]["tag"].lower() == "grateful" and top[0]["count"] == 2


def test_unit_compute_top_emotions_empty():
    assert compute_top_emotions([{"emotion_tags": []}]) == []


def test_unit_compute_day_of_week_returns_all_7_days():
    rows = compute_day_of_week(_sample_docs())
    assert len(rows) == 7
    assert [r["day"] for r in rows] == ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


def test_unit_compute_activity_correlations_threshold_false():
    docs = [{"mood": "happy", "intensity": 5, "activities": ["Work"]}]
    items, sufficient = compute_activity_correlations(docs)
    assert len(items) == 1 and sufficient is False


def test_unit_compute_activity_correlations_threshold_true():
    items, sufficient = compute_activity_correlations(_sample_docs())
    assert sufficient is True
    assert items[0]["avg_score"] >= items[-1]["avg_score"]


def test_unit_compute_intensity_buckets():
    buckets = compute_intensity_buckets(_sample_docs())
    by_range = {b["range"]: b["count"] for b in buckets}
    assert by_range["Low (1–3)"] == 1
    assert by_range["Moderate (4–6)"] == 1
    assert by_range["High (7–10)"] == 2


def test_unit_compute_daily_trends_optional_sleep_stress_none():
    docs = [{"mood": "neutral", "intensity": 5, "recorded_at": utc_now()}]
    pts = compute_daily_trends(docs)
    assert pts[0]["avg_sleep"] is None and pts[0]["avg_stress"] is None


# ================= 7. API FUNCTIONAL, SECURITY & EDGE TESTS (40) =================

@pytest.mark.asyncio
@pytest.mark.parametrize(
    "endpoint",
    [
        "/api/auth/me",
        "/api/users/profile",
        "/api/users/export",
        "/api/moods/",
        "/api/moods/today",
        "/api/moods/history",
        "/api/journals/",
        "/api/analytics/overview",
        "/api/analytics/daily",
        "/api/analytics/weekly",
        "/api/analytics/monthly",
        "/api/analytics/mood-distribution",
        "/api/analytics/trends",
        "/api/dashboard/summary",
        "/api/dashboard/recent-moods",
        "/api/dashboard/recent-journals",
        "/api/dashboard/insights",
    ],
)
async def test_security_protected_endpoint_requires_bearer_token(client: AsyncClient, endpoint):
    res = await client.get(endpoint)
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "MISSING_TOKEN"


@pytest.mark.asyncio
async def test_security_headers_present_on_root_and_errors(client: AsyncClient):
    root = await client.get("/")
    assert root.status_code == 200
    assert root.headers["x-content-type-options"] == "nosniff"
    assert root.headers["x-frame-options"] == "DENY"
    assert root.headers["referrer-policy"] == "strict-origin-when-cross-origin"


@pytest.mark.asyncio
async def test_security_validation_error_uses_structured_envelope(client: AsyncClient):
    res = await client.post("/api/auth/register", json={"name": "X", "email": "bad", "password": "1"})
    assert res.status_code == 422
    body = res.json()
    assert body["error"]["code"] == "VALIDATION_ERROR"
    assert isinstance(body["error"]["details"], list) and len(body["error"]["details"]) >= 1


@pytest.mark.asyncio
async def test_security_cannot_forge_user_id_on_mood_creation(client: AsyncClient):
    headers_a, data_a = await register_and_get_headers(client, name="Owner A", email="ownera@example.com")
    headers_b, data_b = await register_and_get_headers(client, name="User B", email="userb@example.com")
    res = await client.post(
        "/api/moods/",
        headers=headers_b,
        json={"mood": "happy", "intensity": 8, "user_id": data_a["user"]["id"]},
    )
    assert res.status_code == 201
    assert res.json()["user_id"] == data_b["user"]["id"]
    assert (await client.get("/api/moods/", headers=headers_a)).json()["total"] == 0


@pytest.mark.asyncio
async def test_security_malformed_jwt_rejected(client: AsyncClient):
    res = await client.get("/api/auth/me", headers={"Authorization": "Bearer not.a.jwt"})
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_security_refresh_token_cannot_be_used_as_access_token(client: AsyncClient):
    _, data = await register_and_get_headers(client, name="Swap", email="swap@example.com", client_type="mobile")
    res = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {data['refresh_token']}"})
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_security_invalid_journal_object_id_returns_400(client: AsyncClient):
    headers, _ = await register_and_get_headers(client, name="OID", email="oid@example.com")
    res = await client.get("/api/journals/bad-id", headers=headers)
    assert res.status_code == 400
    assert res.json()["error"]["code"] == "INVALID_ID"


@pytest.mark.asyncio
async def test_functional_mood_pagination_and_mood_filter(client: AsyncClient):
    headers, _ = await register_and_get_headers(client, name="Pager", email="pager@example.com")
    for idx in range(5):
        await client.post("/api/moods/", headers=headers, json={"mood": "happy" if idx < 3 else "calm", "intensity": 5 + idx})
    page1 = (await client.get("/api/moods/?page=1&page_size=2", headers=headers)).json()
    assert page1["total"] == 5 and len(page1["items"]) == 2 and page1["total_pages"] == 3
    only_calm = (await client.get("/api/moods/?mood=calm", headers=headers)).json()
    assert only_calm["total"] == 2


@pytest.mark.asyncio
async def test_functional_journal_search_emotion_tag_and_mood_filter(client: AsyncClient):
    headers, _ = await register_and_get_headers(client, name="JFilter", email="jfilter@example.com")
    m = (await client.post("/api/moods/", headers=headers, json={"mood": "excited", "intensity": 9})).json()
    await client.post("/api/journals/", headers=headers, json={"title": "Launch Day", "content": "Shipped it!", "emotion_tags": ["Proud"], "mood_id": m["id"]})
    await client.post("/api/journals/", headers=headers, json={"title": "Quiet Tea", "content": "Relaxing evening", "emotion_tags": ["Peaceful"]})

    by_tag = (await client.get("/api/journals/?emotion_tag=proud", headers=headers)).json()
    assert by_tag["total"] == 1
    by_mood = (await client.get(f"/api/journals/?mood_id={m['id']}", headers=headers)).json()
    assert by_mood["total"] == 1
    by_date = (await client.get(f"/api/journals/?start_date={date.today().isoformat()}", headers=headers)).json()
    assert by_date["total"] == 2


@pytest.mark.asyncio
async def test_functional_empty_dashboard_and_analytics_onboarding(client: AsyncClient):
    headers, _ = await register_and_get_headers(client, name="Newbie", email="newbie@example.com")
    summary = (await client.get("/api/dashboard/summary", headers=headers)).json()
    assert summary["total_moods"] == 0 and summary["today_latest_mood"] is None
    insights = (await client.get("/api/dashboard/insights", headers=headers)).json()
    assert insights["based_on_entries"] == 0 and insights["insights"][0]["id"] == "get-started"
    overview = (await client.get("/api/analytics/overview", headers=headers)).json()
    assert overview["avg_mood_score"] is None


@pytest.mark.asyncio
async def test_functional_insights_cover_sleep_and_stress_patterns(client: AsyncClient):
    headers, _ = await register_and_get_headers(client, name="Insight", email="insight@example.com")
    now = datetime.now(timezone.utc)
    samples = [
        ("very_happy", 9, 9, 7, now - timedelta(days=0)),
        ("happy", 8, 8, 8, now - timedelta(days=1)),
        ("stressed", 7, 3, 9, now - timedelta(days=2)),
        ("sad", 6, 3, 7, now - timedelta(days=3)),
        ("calm", 6, 8, 7, now - timedelta(days=4)),
    ]
    for mood, intensity, sleep, stress, dt in samples:
        await client.post(
            "/api/moods/",
            headers=headers,
            json={"mood": mood, "intensity": intensity, "sleep_quality": sleep, "stress_level": stress, "recorded_at": dt.isoformat()},
        )
    ins = (await client.get("/api/dashboard/insights", headers=headers)).json()
    ids = {item["id"] for item in ins["insights"]}
    assert "sleep-mood-link" in ids
    assert "stress-elevated" in ids


@pytest.mark.asyncio
async def test_functional_profile_clear_avatar_to_null(client: AsyncClient):
    headers, _ = await register_and_get_headers(client, name="Ava", email="ava@example.com")
    await client.put("/api/users/profile", headers=headers, json={"profile_image": "https://example.com/a.png"})
    cleared = (await client.put("/api/users/profile", headers=headers, json={"profile_image": ""})).json()
    assert cleared["profile_image"] is None


@pytest.mark.asyncio
async def test_functional_api_root_and_meta_options(client: AsyncClient):
    root = (await client.get("/")).json()
    assert root["docs"] == "/docs" and root["redoc"] == "/redoc"
    meta = (await client.get("/api/meta/mood-options")).json()
    assert len(meta["moods"]) == 10 and len(meta["suggested_emotion_tags"]) >= 10


@pytest.mark.asyncio
async def test_functional_mood_today_with_target_date(client: AsyncClient):
    headers, _ = await register_and_get_headers(client, name="TD", email="td@example.com")
    past = datetime(2026, 6, 15, 10, 0, tzinfo=timezone.utc)
    await client.post("/api/moods/", headers=headers, json={"mood": "calm", "intensity": 6, "recorded_at": past.isoformat()})
    res = (await client.get("/api/moods/today?target_date=2026-06-15", headers=headers)).json()
    assert res["count"] == 1 and res["date"] == "2026-06-15"


@pytest.mark.asyncio
async def test_functional_delete_nonexistent_mood_and_journal_return_404(client: AsyncClient):
    headers, _ = await register_and_get_headers(client, name="Missing", email="missing@example.com")
    fake = str(ObjectId())
    assert (await client.delete(f"/api/moods/{fake}", headers=headers)).status_code == 404
    assert (await client.delete(f"/api/journals/{fake}", headers=headers)).status_code == 404


@pytest.mark.asyncio
async def test_functional_analytics_date_window_filtering(client: AsyncClient):
    headers, _ = await register_and_get_headers(client, name="Win", email="win@example.com")
    old = datetime(2026, 1, 5, 10, 0, tzinfo=timezone.utc)
    recent = datetime(2026, 12, 15, 10, 0, tzinfo=timezone.utc)
    await client.post("/api/moods/", headers=headers, json={"mood": "sad", "intensity": 4, "recorded_at": old.isoformat()})
    await client.post("/api/moods/", headers=headers, json={"mood": "happy", "intensity": 8, "recorded_at": recent.isoformat()})
    ov = (await client.get("/api/analytics/overview?start_date=2026-12-01&end_date=2026-12-31", headers=headers)).json()
    assert ov["total_moods"] == 1 and ov["most_frequent_mood"] == "happy"


@pytest.mark.asyncio
async def test_functional_password_change_revokes_previous_refresh_token(client: AsyncClient):
    headers, data = await register_and_get_headers(client, name="Rev", email="rev@example.com", password="OldPassword1", client_type="mobile")
    old_rt = data["refresh_token"]
    chg = await client.put("/api/users/change-password", headers=headers, json={"current_password": "OldPassword1", "new_password": "NewPassword9"})
    assert chg.status_code == 200
    assert (await client.post("/api/auth/refresh", json={"refresh_token": old_rt})).status_code == 401


@pytest.mark.asyncio
async def test_functional_reset_password_revokes_existing_sessions(client: AsyncClient):
    _, data = await register_and_get_headers(client, name="RST", email="rst@example.com", password="OldPassword1", client_type="mobile")
    old_rt = data["refresh_token"]
    forgot = (await client.post("/api/auth/forgot-password", json={"email": "rst@example.com"})).json()
    tok = forgot["reset_token_preview"]
    assert (await client.post("/api/auth/reset-password", json={"token": tok, "new_password": "NewPassword9"})).status_code == 200
    assert (await client.post("/api/auth/refresh", json={"refresh_token": old_rt})).status_code == 401


@pytest.mark.asyncio
async def test_functional_export_excludes_other_users_records(client: AsyncClient):
    h_a, _ = await register_and_get_headers(client, name="ExpA", email="expa@example.com")
    h_b, _ = await register_and_get_headers(client, name="ExpB", email="expb@example.com")
    await client.post("/api/moods/", headers=h_a, json={"mood": "happy", "intensity": 7})
    await client.post("/api/journals/", headers=h_a, json={"title": "A only", "content": "Secret A"})
    exp_b = (await client.get("/api/users/export", headers=h_b)).json()
    assert exp_b["mood_count"] == 0 and exp_b["journal_count"] == 0
    assert "Secret A" not in str(exp_b)


@pytest.mark.asyncio
async def test_functional_user_cascade_delete_preserves_other_user(client: AsyncClient):
    h_a, _ = await register_and_get_headers(client, name="DelA", email="dela@example.com", password="Password123")
    h_b, _ = await register_and_get_headers(client, name="KeepB", email="keepb@example.com", password="Password123")
    await client.post("/api/moods/", headers=h_a, json={"mood": "calm", "intensity": 5})
    await client.post("/api/moods/", headers=h_b, json={"mood": "happy", "intensity": 8})
    await client.request("DELETE", "/api/users/account", headers=h_a, json={"password": "Password123", "confirm_text": "DELETE"})
    assert (await client.get("/api/moods/", headers=h_b)).json()["total"] == 1


@pytest.mark.asyncio
async def test_functional_mood_regex_special_chars_safe_in_search(client: AsyncClient):
    headers, _ = await register_and_get_headers(client, name="Regex", email="regex@example.com")
    await client.post("/api/moods/", headers=headers, json={"mood": "happy", "intensity": 6, "notes": "100% (great) day [yes]"})
    res = await client.get("/api/moods/history?search=(great)", headers=headers)
    assert res.status_code == 200 and res.json()["total"] == 1


@pytest.mark.asyncio
async def test_functional_login_with_uppercase_email(client: AsyncClient):
    await register_and_get_headers(client, name="Case", email="case@example.com", password="Password123")
    res = await client.post("/api/auth/login", json={"email": "CASE@EXAMPLE.COM", "password": "Password123"})
    assert res.status_code == 200


@pytest.mark.asyncio
async def test_functional_logout_with_no_token_returns_200(client: AsyncClient):
    res = await client.post("/api/auth/logout", json={})
    assert res.status_code == 200


@pytest.mark.asyncio
async def test_functional_refresh_without_token_returns_401(client: AsyncClient):
    res = await client.post("/api/auth/refresh", json={})
    assert res.status_code == 401
