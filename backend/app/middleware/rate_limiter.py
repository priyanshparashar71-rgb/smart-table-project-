import threading
import time
from collections import defaultdict, deque
from fastapi import HTTPException, Request


class RateLimiter:
    """In-memory sliding-window IP rate limiter dependency for FastAPI routes."""

    def __init__(self, max_requests: int, window_seconds: int, message: str):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.message = message
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def _client_ip(self, request: Request) -> str:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
        if request.client and request.client.host:
            return request.client.host
        return "unknown"

    def __call__(self, request: Request) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        ip = self._client_ip(request)

        with self._lock:
            bucket = self._hits[ip]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                raise HTTPException(status_code=429, detail=self.message)
            bucket.append(now)


auth_limiter = RateLimiter(
    max_requests=25,
    window_seconds=15 * 60,
    message="Too many login attempts. Please try again after 15 minutes.",
)

public_submission_limiter = RateLimiter(
    max_requests=60,
    window_seconds=15 * 60,
    message="Too many requests from this IP. Please slow down and try again shortly.",
)
