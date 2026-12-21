# MongoDB Atlas Database Schema

Database name (configurable via `DATABASE_NAME`): `mood_tracker_db`

All cross-collection relationships use `bson.ObjectId` references. All timestamps are stored as timezone-aware **UTC** `ISODate` values.

---

## Collections

### 1. `users`

Stores account credentials (Argon2id hash only) and user preferences.

```json
{
  "_id": "ObjectId",
  "name": "string (2–100 chars)",
  "email": "string (lowercased, unique)",
  "hashed_password": "string (Argon2id PHC string)",
  "profile_image": "string | null (HTTP/HTTPS URL)",
  "preferences": {
    "daily_reminder_enabled": "boolean",
    "daily_reminder_time": "string (HH:MM)",
    "weekly_summary_email": "boolean",
    "wellness_insights_enabled": "boolean",
    "private_journal_lock": "boolean",
    "share_anonymous_analytics": "boolean",
    "theme": "string ('light' | 'calm-lavender' | 'soft-mint')",
    "timezone": "string"
  },
  "created_at": "ISODate (UTC)",
  "updated_at": "ISODate (UTC)"
}
```

**Indexes:**
- `idx_users_email_unique`: `{ email: 1 }` (`unique: true`)

---

### 2. `moods`

Stores daily mood check-ins owned strictly by `user_id`.

```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId -> users._id",
  "mood": "string (enum: very_happy, happy, neutral, sad, very_sad, angry, anxious, stressed, calm, excited)",
  "intensity": "int (1–10)",
  "emotion_tags": ["string (max 12, each <=40 chars)"],
  "notes": "string | null (<=2000 chars)",
  "activities": ["string (max 12, each <=40 chars)"],
  "sleep_quality": "int (1–10) | null",
  "stress_level": "int (1–10) | null",
  "recorded_at": "ISODate (UTC)",
  "created_at": "ISODate (UTC)",
  "updated_at": "ISODate (UTC)"
}
```

**Indexes:**
- `idx_moods_user_recorded_at`: `{ user_id: 1, recorded_at: -1 }`
- `idx_moods_user_mood`: `{ user_id: 1, mood: 1 }`

---

### 3. `journals`

Stores private personal reflections owned strictly by `user_id`, optionally linked to a mood document.

```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId -> users._id",
  "title": "string (1–160 chars)",
  "content": "string (1–15000 chars)",
  "emotion_tags": ["string (max 12)"],
  "mood_id": "ObjectId -> moods._id | null",
  "created_at": "ISODate (UTC)",
  "updated_at": "ISODate (UTC)"
}
```

**Indexes:**
- `idx_journals_user_created_at`: `{ user_id: 1, created_at: -1 }`
- `idx_journals_user_mood_id`: `{ user_id: 1, mood_id: 1 }`

Deleting a mood document automatically detaches it from referencing journals (`mood_id: null`). Deleting a user account cascades across `moods`, `journals`, `refresh_tokens`, and `password_reset_tokens`.

---

### 4. `refresh_tokens`

Supports refresh-token rotation, revocation, and reuse detection across web and mobile sessions. Raw tokens are **never** stored.

```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId -> users._id",
  "token_hash": "string (SHA-256 hex digest, unique)",
  "client_type": "string ('web' | 'mobile')",
  "expires_at": "ISODate (UTC)",
  "revoked_at": "ISODate (UTC) | null",
  "created_at": "ISODate (UTC)"
}
```

**Indexes:**
- `idx_refresh_tokens_hash_unique`: `{ token_hash: 1 }` (`unique: true`)
- `idx_refresh_tokens_user_id`: `{ user_id: 1 }`
- `idx_refresh_tokens_ttl`: `{ expires_at: 1 }` (`expireAfterSeconds: 0`)

---

### 5. `password_reset_tokens`

Single-use reset tokens hashed with SHA-256 and automatically purged after expiration.

```json
{
  "_id": "ObjectId",
  "user_id": "ObjectId -> users._id",
  "token_hash": "string (SHA-256 hex digest, unique)",
  "expires_at": "ISODate (UTC)",
  "used_at": "ISODate (UTC) | null",
  "created_at": "ISODate (UTC)"
}
```

**Indexes:**
- `idx_reset_tokens_hash_unique`: `{ token_hash: 1 }` (`unique: true`)
- `idx_reset_tokens_user_id`: `{ user_id: 1 }`
- `idx_reset_tokens_ttl`: `{ expires_at: 1 }` (`expireAfterSeconds: 0`)
