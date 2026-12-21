# System Architecture

## Overview

SerenePulse follows a **three-directory monorepo architecture** where a single, platform-independent FastAPI backend acts as the exclusive gateway to MongoDB Atlas:

```text
┌───────────────────────────┐
│  React Web Application    │
│  (frontend/)              │
│  Vite · Tailwind · Charts │
└─────────────┬─────────────┘
              │ HTTPS REST (JSON + Bearer JWT / HttpOnly Cookie)
              ▼
┌───────────────────────────┐        ┌───────────────────────────┐
│  FastAPI Backend Service  │◄───────┤  React Native Mobile App  │
│  (backend/)               │ HTTPS  │  (mobile/ — Future Phase) │
│  Auth · Moods · Journals  │ REST   │  Expo SecureStore /       │
│  Analytics · Dashboard    │        │  Keychain / Keystore      │
└─────────────┬─────────────┘        └───────────────────────────┘
              │ PyMongo Async API (TLS / SRV)
              ▼
┌───────────────────────────┐
│       MongoDB Atlas       │
│  users · moods · journals │
│  refresh_tokens · resets  │
└───────────────────────────┘
```

**Core Invariant:** Neither the React frontend nor the future React Native app ever connects directly to MongoDB Atlas or receives database credentials.

---

## Backend Layered Design

```text
HTTP Request
   │
   ▼
Routes (app/api/routes/*.py)         ── Pydantic validation, rate limiting, cookies
   │
   ▼
Dependencies (app/api/dependencies)  ── JWT verification → authenticated user ObjectId
   │
   ▼
Services (app/services/*.py)         ── Ownership checks, business rules, analytics
   │
   ▼
Models (app/models/*.py)             ── Canonical document builders & defaults
   │
   ▼
DatabaseManager (app/core/database)  ── AsyncMongoClient lifecycle, health check, indexes
```

---

## Cross-Platform Authentication Flow

1. **Web Client (`client_type: "web"`):**
   - `POST /api/auth/login` or `/register` sets an `HttpOnly`, `SameSite=Lax` (`Secure` in production) refresh cookie scoped to `/api/auth` AND returns `access_token` in JSON.
   - Access tokens are sent on protected requests via `Authorization: Bearer <token>`.
   - On `401`, the Axios interceptor performs a single-flight `POST /api/auth/refresh` using the cookie, updates the access token, and replays queued requests.
2. **Future Mobile Client (`client_type: "mobile"`):**
   - Skips browser cookies and stores both `access_token` and `refresh_token` from the JSON response inside hardware-backed storage (iOS Keychain / Android Keystore).
   - Refreshes via `POST /api/auth/refresh` with `{ "refresh_token": "<token>" }`.
   - Every refresh **rotates** the refresh token and stores only its SHA-256 hash. Reusing a revoked token triggers automatic revocation of all active sessions for that user.

---

## Security & Privacy Boundaries

- **Owner Isolation:** Every mood and journal query filters by `{"user_id": authenticated_user_oid}`. Request bodies never dictate record ownership.
- **Private Journal Protection:** Journal `content` and `title` are never queried by `/api/analytics/*` or `/api/dashboard/insights`.
- **Single-Use Password Resets:** Reset tokens are random 256-bit strings stored hashed with SHA-256 and TTL expiry. In non-production environments only, `reset_token_preview` enables end-to-end testing without SMTP.
- **Rate Limiting:** Sliding-window rate limiting guards `/register`, `/login`, `/refresh`, `/forgot-password`, and `/reset-password`. For horizontally scaled multi-worker production, replace `SlidingWindowRateLimiter` with a Redis-backed limiter.

---

## Future Research Module Architecture

The package `backend/app/research/` is isolated for the project's academic component:

> *Mobile Apps for Mood Tracking: An Analysis of Features and User Reviews*

Planned extensions include verified app feature matrices, review dataset ingestion, sentiment classification, and comparative visualization endpoints (`/api/research/*`). No personal user journal content will ever enter the research pipeline, and only verified or clearly labeled synthetic datasets may be used.
