"""Per IP login throttle. In memory, so it counts per backend process."""

import time
from collections import defaultdict, deque
from threading import Lock

from app.core.config import get_settings
from app.core.errors import ApiError

_attempts: dict[str, deque[float]] = defaultdict(deque)
_lock = Lock()


def check_login_rate(ip: str | None) -> None:
    """Counts every login try from this IP and refuses when the window is full."""
    settings = get_settings()
    now = time.monotonic()
    with _lock:
        hits = _attempts[ip or "unknown"]
        while hits and now - hits[0] > settings.login_ip_window_seconds:
            hits.popleft()
        if len(hits) >= settings.login_ip_max_attempts:
            raise ApiError(
                429, "too_many_requests", "Too many login attempts. Please wait a minute."
            )
        hits.append(now)


def reset() -> None:
    with _lock:
        _attempts.clear()
