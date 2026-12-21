# REST API Documentation

- **Base URL (local):** `http://localhost:8000/api`
- **Interactive Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`

All endpoints return consistent JSON payloads and standard HTTP status codes, identical for both web and future React Native mobile clients.

## Authentication Header

Protected routes require:

```http
Authorization: Bearer <access_token>
```

## Standard Error Format

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password.",
    "details": null
  }
}
```

Validation errors (`422`) populate `details` with `[{ "field": "...", "message": "..." }]`.

---

## System & Metadata

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service & MongoDB Atlas connectivity status (`ok` / `degraded`) |
| `GET` | `/api/meta/mood-options` | Public | Canonical mood keys, labels, scores, colors, suggested tags & activities |

---

## Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public (rate-limited) | Create account; returns `201` with token pair + `user` |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate; returns token pair + `user` |
| `POST` | `/api/auth/refresh` | Cookie or JSON `refresh_token` | Rotate refresh token & issue new token pair |
| `POST` | `/api/auth/logout` | Cookie or JSON `refresh_token` | Revoke refresh token & clear cookie |
| `POST` | `/api/auth/forgot-password` | Public (rate-limited) | Request single-use reset token (generic response) |
| `POST` | `/api/auth/reset-password` | Public (rate-limited) | Set new password & revoke active sessions |
| `GET` | `/api/auth/me` | Bearer JWT | Return current authenticated user |

### Example: Login (Web or Mobile)

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "maya@example.com",
  "password": "Password123",
  "client_type": "mobile"
}
```

Response (`200 OK`):

```json
{
  "access_token": "eyJ...",
  "refresh_token": "eyJ...",
  "token_type": "bearer",
  "expires_in": 1800,
  "user": {
    "id": "6762...",
    "name": "Maya Patel",
    "email": "maya@example.com",
    "profile_image": null,
    "preferences": {
      "daily_reminder_enabled": true,
      "daily_reminder_time": "20:00",
      "weekly_summary_email": true,
      "wellness_insights_enabled": true,
      "private_journal_lock": false,
      "share_anonymous_analytics": false,
      "theme": "light",
      "timezone": "UTC"
    },
    "created_at": "2026-12-18T14:00:00Z",
    "updated_at": "2026-12-18T14:00:00Z"
  }
}
```

---

## Users (`/api/users`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users/profile` | Bearer JWT | Get profile & preferences |
| `PUT` | `/api/users/profile` | Bearer JWT | Update name, profile_image, or preferences |
| `PUT` | `/api/users/change-password` | Bearer JWT | Change password & revoke existing refresh tokens |
| `GET` | `/api/users/export` | Bearer JWT | Export user profile, moods, and journals as JSON |
| `DELETE` | `/api/users/account` | Bearer JWT | Permanently delete account (`password` + `confirm_text: "DELETE"`) |

---

## Moods (`/api/moods`)

Valid mood values: `very_happy`, `happy`, `neutral`, `sad`, `very_sad`, `angry`, `anxious`, `stressed`, `calm`, `excited`.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/moods/` | Bearer JWT | Create mood entry (`201`); supports `allow_multiple_today` |
| `GET` | `/api/moods/` | Bearer JWT | Paginated list (`start_date`, `end_date`, `mood`, `search`, `page`, `page_size`) |
| `GET` | `/api/moods/today` | Bearer JWT | Today's summary (`target_date` optional) |
| `GET` | `/api/moods/history` | Bearer JWT | Searchable mood history (`page_size` up to 200) |
| `GET` | `/api/moods/{mood_id}` | Bearer JWT | Get single mood owned by current user |
| `PUT` | `/api/moods/{mood_id}` | Bearer JWT | Update owned mood entry |
| `DELETE` | `/api/moods/{mood_id}` | Bearer JWT | Delete owned mood & unlink referencing journals |

### Example: Create Mood

```http
POST /api/moods/
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "mood": "calm",
  "intensity": 7,
  "notes": "Morning walk helped clear my mind.",
  "emotion_tags": ["Peaceful", "Grateful"],
  "activities": ["Walking", "Nature"],
  "sleep_quality": 8,
  "stress_level": 3,
  "allow_multiple_today": true
}
```

---

## Journals (`/api/journals`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/journals/` | Bearer JWT | Create private reflection (`mood_id` optional, ownership verified) |
| `GET` | `/api/journals/` | Bearer JWT | List private entries (`start_date`, `end_date`, `search`, `emotion_tag`, `mood_id`, `page`, `page_size`) |
| `GET` | `/api/journals/{journal_id}` | Bearer JWT | Read single private entry owned by current user |
| `PUT` | `/api/journals/{journal_id}` | Bearer JWT | Update owned journal entry |
| `DELETE` | `/api/journals/{journal_id}` | Bearer JWT | Permanently delete owned journal entry |

---

## Analytics (`/api/analytics`)

All accept optional `start_date=YYYY-MM-DD` and `end_date=YYYY-MM-DD`. Never return private journal content.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/analytics/overview` | Bearer JWT | Totals, averages (mood score, intensity, sleep, stress), top mood, streaks |
| `GET` | `/api/analytics/daily` | Bearer JWT | Daily trend series |
| `GET` | `/api/analytics/weekly` | Bearer JWT | ISO weekly trend series |
| `GET` | `/api/analytics/monthly` | Bearer JWT | Monthly trend series |
| `GET` | `/api/analytics/mood-distribution` | Bearer JWT | Counts, percentages, colors, and avg intensity per mood |
| `GET` | `/api/analytics/trends` | Bearer JWT | Combined daily/weekly/monthly, top emotions, weekday patterns, intensity buckets, and activity correlations |

---

## Dashboard (`/api/dashboard`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/summary` | Bearer JWT | Greeting name, today's mood, counts, streaks, weekly overview, distribution |
| `GET` | `/api/dashboard/recent-moods` | Bearer JWT | Latest mood entries (`limit`, default 5) |
| `GET` | `/api/dashboard/recent-journals` | Bearer JWT | Latest private journal entries (`limit`, default 4) |
| `GET` | `/api/dashboard/insights` | Bearer JWT | Data-driven personalized wellness insights |
