"""Centralized MongoDB Atlas connection manager using PyMongo Async API."""

import logging
from typing import Any

from pymongo import ASCENDING, DESCENDING, AsyncMongoClient
from pymongo.errors import ConnectionFailure, PyMongoError

from app.core.config import Settings, get_settings
from app.core.exceptions import ServiceUnavailableError

logger = logging.getLogger(__name__)


class DatabaseManager:
    """Manages AsyncMongoClient lifecycle, health checks, and index creation."""

    def __init__(self) -> None:
        self._client: AsyncMongoClient | None = None
        self._db: Any = None
        self._override_db: Any = None
        self._status: str = "disconnected"
        self._database_name: str = ""

    @property
    def status(self) -> str:
        if self._override_db is not None:
            return "connected"
        return self._status

    def set_database_override(self, db: Any | None) -> None:
        """Allow isolated test suites to inject a test database cleanly."""
        self._override_db = db

    async def connect(self, settings: Settings | None = None) -> None:
        """Initialize the MongoDB Atlas client, verify connectivity, and create indexes."""
        cfg = settings or get_settings()
        self._database_name = cfg.database_name

        if self._override_db is not None:
            self._status = "connected"
            return

        if not cfg.mongodb_configured:
            self._status = "unconfigured"
            logger.warning(
                "MongoDB URI is not yet configured with a cluster host. "
                "Set MONGODB_URI in backend/.env to connect to MongoDB Atlas."
            )
            return

        try:
            self._client = AsyncMongoClient(
                cfg.mongodb_uri,
                serverSelectionTimeoutMS=5000,
                connectTimeoutMS=5000,
                socketTimeoutMS=10000,
                tz_aware=True,
                appname="SerenePulseMoodTracker",
            )
            await self._client.admin.command("ping")
            self._db = self._client[cfg.database_name]
            await self.ensure_indexes(self._db)
            self._status = "connected"
            logger.info("Connected to MongoDB database '%s'.", cfg.database_name)
        except (ConnectionFailure, PyMongoError, ValueError) as exc:
            self._status = "disconnected"
            # Never log connection string or credentials
            logger.error("Failed to connect to MongoDB (%s).", type(exc).__name__)
            if self._client is not None:
                await self._client.close()
                self._client = None
            self._db = None

    async def close(self) -> None:
        """Gracefully close the MongoDB client connection."""
        if self._client is not None:
            await self._client.close()
            self._client = None
        self._db = None
        if self._override_db is None:
            self._status = "disconnected"
        logger.info("MongoDB connection closed.")

    async def ping(self) -> bool:
        """Check live connectivity to MongoDB."""
        if self._override_db is not None:
            return True
        if self._client is None:
            return False
        try:
            await self._client.admin.command("ping")
            self._status = "connected"
            return True
        except PyMongoError:
            self._status = "disconnected"
            return False

    def get_database(self) -> Any:
        """Return active database handle or raise 503 if unavailable."""
        if self._override_db is not None:
            return self._override_db
        if self._db is None:
            if self._status == "unconfigured":
                raise ServiceUnavailableError(
                    "Database is not configured yet. Set MONGODB_URI with your MongoDB Atlas cluster host in backend/.env.",
                    code="DATABASE_UNCONFIGURED",
                )
            raise ServiceUnavailableError(
                "Database connection is currently unavailable. Verify MongoDB Atlas connectivity and IP access list.",
                code="DATABASE_UNAVAILABLE",
            )
        return self._db

    @staticmethod
    async def ensure_indexes(db: Any) -> None:
        """Idempotently create required indexes for users, moods, journals, and tokens."""
        await db["users"].create_index([("email", ASCENDING)], unique=True, name="idx_users_email_unique")

        await db["moods"].create_index(
            [("user_id", ASCENDING), ("recorded_at", DESCENDING)],
            name="idx_moods_user_recorded_at",
        )
        await db["moods"].create_index(
            [("user_id", ASCENDING), ("mood", ASCENDING)],
            name="idx_moods_user_mood",
        )

        await db["journals"].create_index(
            [("user_id", ASCENDING), ("created_at", DESCENDING)],
            name="idx_journals_user_created_at",
        )
        await db["journals"].create_index(
            [("user_id", ASCENDING), ("mood_id", ASCENDING)],
            name="idx_journals_user_mood_id",
        )

        await db["refresh_tokens"].create_index(
            [("token_hash", ASCENDING)],
            unique=True,
            name="idx_refresh_tokens_hash_unique",
        )
        await db["refresh_tokens"].create_index(
            [("user_id", ASCENDING)],
            name="idx_refresh_tokens_user_id",
        )
        await db["refresh_tokens"].create_index(
            [("expires_at", ASCENDING)],
            expireAfterSeconds=0,
            name="idx_refresh_tokens_ttl",
        )

        await db["password_reset_tokens"].create_index(
            [("token_hash", ASCENDING)],
            unique=True,
            name="idx_reset_tokens_hash_unique",
        )
        await db["password_reset_tokens"].create_index(
            [("user_id", ASCENDING)],
            name="idx_reset_tokens_user_id",
        )
        await db["password_reset_tokens"].create_index(
            [("expires_at", ASCENDING)],
            expireAfterSeconds=0,
            name="idx_reset_tokens_ttl",
        )


db_manager = DatabaseManager()


def get_db() -> Any:
    """FastAPI dependency returning the active database handle."""
    return db_manager.get_database()
