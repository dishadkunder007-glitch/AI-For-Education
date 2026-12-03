"""Thread-safe in-memory sliding-window rate limiter for AI tutor and sensitive endpoints."""

from collections import defaultdict, deque
from threading import Lock
import time
from typing import Deque, Dict

from app.core.exceptions import RateLimitError


class SlidingWindowRateLimiter:
    """Simple per-key sliding-window rate limiter."""

    def __init__(self) -> None:
        self._buckets: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check_and_record(
        self,
        key: str,
        *,
        limit: int,
        window_seconds: int = 60,
        message: str = "Too many requests. Please wait a moment and try again.",
    ) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= limit:
                raise RateLimitError(message, details={"limit": limit, "window_seconds": window_seconds})
            bucket.append(now)

    def clear(self) -> None:
        """Reset rate-limiter buckets (used in automated tests)."""
        with self._lock:
            self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()
