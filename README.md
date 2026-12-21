# SerenePulse — Mood Tracking & Mental Wellness Platform

> **Project Title:** Mobile Apps for Mood Tracking: An Analysis of Features and User Reviews

A full-stack, privacy-first mood tracking and mental wellness platform built with **React.js + Tailwind CSS + Recharts**, **Python FastAPI**, and **MongoDB Atlas (PyMongo Async API)**. Engineered from day one with a shared, platform-independent REST API so a future **React Native (Android & iOS)** mobile application connects to the exact same backend and database without changes.

```text
React Web Application (frontend/)  ─┐
                                    ├──► FastAPI REST API (backend/) ──► MongoDB Atlas
React Native Mobile (mobile/)      ─┘       (future phase)
```

---

## Repository Structure

```text
mood-tracker/
├── frontend/                   # React.js (Vite + Tailwind CSS + Recharts) web app
│   ├── public/                 # Favicon & static assets
│   └── src/
│       ├── components/         # common, layout, dashboard, mood, journal, charts
│       ├── pages/              # landing, auth, dashboard, mood, journal, analytics, profile, settings
│       ├── services/           # Axios client + domain API modules
│       ├── context/            # AuthContext & ToastContext
│       ├── hooks/              # useAuth, useToast, useDebounce
│       ├── routes/             # ProtectedRoute & AppRoutes
│       ├── utils/              # Mood metadata, date helpers, formatters
│       ├── styles/             # Tailwind CSS & wellness theme
│       └── test/               # Vitest + React Testing Library tests
├── backend/                    # Python FastAPI REST API & MongoDB Atlas layer
│   ├── app/
│   │   ├── api/                # Dependencies & routes (auth, users, moods, journals, analytics, dashboard)
│   │   ├── core/               # Config, security (Argon2id + JWT), database, rate limiting, exceptions
│   │   ├── models/             # MongoDB document builders (users, moods, journals, tokens)
│   │   ├── schemas/            # Pydantic validation & response schemas
│   │   ├── services/           # Business logic services
│   │   ├── utils/              # Constants, UTC datetime helpers, ObjectId helpers
│   │   ├── research/           # Reserved modular package for app review/feature analysis
│   │   └── main.py             # FastAPI app entrypoint, CORS, security headers, health check
│   ├── tests/                  # Pytest async integration test suite
│   ├── requirements.txt
│   ├── .env.example
│   └── README.md
├── mobile/                     # Reserved for future React Native (Android/iOS) app
│   └── README.md               # Integration & secure token storage guide
├── docs/
│   ├── architecture.md         # System architecture, auth flow & research extension plan
│   ├── api-documentation.md    # Complete REST API reference & mobile examples
│   └── database-schema.md      # MongoDB Atlas collections, relationships & indexes
├── docker-compose.yml          # Optional local container setup
├── .gitignore
└── README.md
```

---

## Key Features

- **Landing Page** — Responsive wellness marketing page with hero, benefits, features, workflow, privacy highlights, and auth CTAs.
- **Secure Authentication** — Registration, login, logout, forgot/reset password, JWT access tokens, rotating SHA-256-hashed refresh tokens with reuse detection, Argon2id password hashing, and auth rate limiting.
- **Personalized Dashboard** — Welcome greeting, today's mood summary, quick mood check-in widget, tracking streak, weekly overview chart, mood distribution chart, recent moods & journals, and data-driven wellness insights.
- **Daily Mood Tracking** — 10 emotional states (`very_happy`, `happy`, `excited`, `calm`, `neutral`, `anxious`, `stressed`, `sad`, `very_sad`, `angry`), intensity (1–10), notes, emotion tags, activities, sleep quality, stress level, duplicate-entry protection (with option to log multiple per day), CRUD, date/mood filters, and search.
- **Private Personal Journal** — Create, edit, delete, filter by date/search, tag emotions, and link entries to moods. Strictly isolated to the owner and never exposed in analytics.
- **Interactive Analytics** — Custom date ranges, daily/weekly/monthly trend charts, score vs. intensity toggles, mood distribution, frequent emotions, day-of-week patterns, intensity buckets, and activity correlations (computed exclusively from real MongoDB records).
- **Profile & Settings** — Update profile details, change password (revokes other sessions), notification & privacy preferences (including mobile-ready flags), JSON data export, and permanent account deletion.
- **Research Readiness** — Modular `backend/app/research/` package reserved for future comparison of existing mood-tracking apps and verified user review datasets without fabricating data or touching personal journals.

---

## Local Setup & Execution

### Prerequisites

- **Python 3.11+** (tested with 3.12)
- **Node.js 18+** & npm
- **MongoDB Atlas cluster** (M0 free tier works great) with your IP added under *Network Access*

### 1. Backend Setup (FastAPI + MongoDB Atlas)

```bash
cd backend
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` with your MongoDB Atlas connection URI and a generated JWT secret:

```env
MONGODB_URI=mongodb+srv://<USERNAME>:<PASSWORD>@<CLUSTER_HOST>.mongodb.net/?retryWrites=true&w=majority&appName=MoodTracker
DATABASE_NAME=mood_tracker_db
JWT_SECRET_KEY=<output of: python -c "import secrets; print(secrets.token_urlsafe(48))">
FRONTEND_URL=http://localhost:5173
```

Start the FastAPI backend:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- **Health Check:** http://localhost:8000/api/health
- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

### 2. Frontend Setup (React + Vite)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

> **Important:** The React frontend communicates **only** with the FastAPI REST API (`VITE_API_BASE_URL`). It never connects directly to MongoDB Atlas, and database credentials are never exposed to the client.

---

## Running Automated Tests

### Backend Tests (Pytest)

```bash
cd backend
# Windows:
.\venv\Scripts\pytest.exe -v
# macOS / Linux:
# ./venv/bin/pytest -v
```

Tests cover registration, duplicate emails, login, invalid credentials, mobile refresh-token rotation, reuse detection, logout, forgot/reset password, mood CRUD, duplicate prevention, journal CRUD & linking, cross-user data isolation, privacy guarantees against journal leakage, analytics accuracy, profile updates, password changes, JSON export, account deletion, invalid ObjectId handling, and rate limiting.

### Frontend Tests (Vitest)

```bash
cd frontend
npm test
npm run build
```

---

## Security Highlights

- **Argon2id** password hashing via `argon2-cffi`.
- **JWT access tokens** (`30 min` default) + **rotating refresh tokens** stored only as SHA-256 hashes in MongoDB with reuse detection and TTL auto-cleanup.
- **Strict identity & ownership checks**: `user_id` is always derived from the verified Bearer JWT, never trusted from client request bodies.
- **CORS allowlist**, **baseline security headers** (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `HSTS` in production), **Pydantic validation**, and **auth endpoint rate limiting**.
- **Environment-based secrets**: `.env` is gitignored; `.env.example` holds placeholders only.

---

## Documentation

- [System Architecture](docs/architecture.md)
- [REST API Documentation](docs/api-documentation.md)
- [MongoDB Database Schema](docs/database-schema.md)
- [Future Mobile Integration Guide](mobile/README.md)
- [Backend Guide](backend/README.md)
