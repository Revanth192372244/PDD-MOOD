"""Sliding-window rate limiter for authentication endpoints."""

import math
import threading
import time
from collections import defaultdict, deque

from fastapi import Request

from app.core.config import get_settings
from app.core.exceptions import TooManyRequestsError


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter.

    For multi-worker horizontal scaling in production, swap this backend for Redis.
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._events: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, *, max_requests: int, window_seconds: int = 60) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._events[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                retry_after = max(1, math.ceil(window_seconds - (now - bucket[0])))
                raise TooManyRequestsError(
                    "Too many requests. Please wait before trying again.",
                    headers={"Retry-After": str(retry_after)},
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._events.clear()


rate_limiter = SlidingWindowRateLimiter()


def _client_identifier(request: Request) -> str:
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def rate_limit_auth(scope: str, *, max_requests: int | None = None, window_seconds: int = 60):
    """FastAPI dependency enforcing rate limits on auth endpoints."""

    async def dependency(request: Request) -> None:
        settings = get_settings()
        if not settings.rate_limit_enabled:
            return
        limit = max_requests if max_requests is not None else settings.auth_rate_limit_per_minute
        client_id = _client_identifier(request)
        rate_limiter.check(f"{scope}:{client_id}", max_requests=limit, window_seconds=window_seconds)

    return dependency
