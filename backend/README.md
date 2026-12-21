# Backend Service — FastAPI & MongoDB Atlas

Central, platform-independent REST API serving both the **React web app** (`../frontend`) and the future **React Native mobile app** (`../mobile`).

## Stack

- Python 3.11+ / FastAPI
- PyMongo Async API (`pymongo.AsyncMongoClient` with `[srv]` DNS support for MongoDB Atlas)
- Pydantic v2 & pydantic-settings
- Argon2id password hashing (`argon2-cffi`)
- JWT tokens (`PyJWT`) with rotating SHA-256-hashed refresh tokens
- Pytest + pytest-asyncio + HTTPX

## Environment Configuration

Copy `.env.example` to `.env` (never commit `.env`):

| Variable | Description |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string (`mongodb+srv://...`) |
| `DATABASE_NAME` | Target database name (default `mood_tracker_db`) |
| `JWT_SECRET_KEY` | Random secret key (≥32 chars in production) |
| `JWT_ALGORITHM` | Signing algorithm (default `HS256`) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access token TTL (default `30`) |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Refresh token TTL (default `7`) |
| `FRONTEND_URL` | Primary allowed CORS origin |
| `ALLOWED_ORIGINS` | Additional comma-separated CORS origins |
| `COOKIE_SECURE` | Set `true` behind HTTPS in production |
| `RATE_LIMIT_ENABLED` | Enable auth endpoint rate limiting (`true`) |
| `AUTH_RATE_LIMIT_PER_MINUTE` | Max requests per IP per minute on auth endpoints |

## Run Commands

```bash
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8000
```

## Database Health Check

Visit `GET /api/health`:

```json
{
  "status": "ok",
  "version": "1.0.0",
  "environment": "development",
  "database": "connected"
}
```

If `MONGODB_URI` still contains a placeholder host, the API starts gracefully and reports `"database": "unconfigured"` (returning structured `503` responses on DB routes rather than crashing).

## Testing

```bash
.\venv\Scripts\pytest.exe -v
```
