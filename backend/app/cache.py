"""One small in-memory TTL cache.

Key = query name + every filter value, so each filter combination is cached separately.
If BigQuery fails, the last good value is returned and marked stale ("may be out of date").
"""

import threading
from collections.abc import Callable, Hashable
from dataclasses import dataclass
from datetime import UTC, datetime

from cachetools import TTLCache

from app.clients.bigquery import DataSourceError

_MAX_ENTRIES = 2048
_LAST_GOOD_TTL_SECONDS = 7 * 24 * 60 * 60

_lock = threading.Lock()
_fresh: dict[int, TTLCache] = {}
_last_good: TTLCache = TTLCache(maxsize=_MAX_ENTRIES, ttl=_LAST_GOOD_TTL_SECONDS)
# One lock per key that is being computed right now (removed when done).
_computing: dict[Hashable, threading.Lock] = {}


@dataclass(frozen=True)
class CachedValue[T]:
    value: T
    fetched_at: datetime
    stale: bool = False


def cached[T](key: Hashable, ttl_seconds: int, compute: Callable[[], T]) -> CachedValue[T]:
    """Return a cached value for `key`, computing it if missing or expired.

    If several requests ask for the same missing key at once, only the first one runs the query;
    the others wait for it and reuse its answer (saves BigQuery cost and API rate limits).
    """
    with _lock:
        cache = _fresh.setdefault(ttl_seconds, TTLCache(maxsize=_MAX_ENTRIES, ttl=ttl_seconds))
        if key in cache:
            return cache[key]
        key_lock = _computing.setdefault(key, threading.Lock())

    with key_lock:
        # Another request may have finished this key while we waited.
        with _lock:
            if key in cache:
                return cache[key]
        try:
            return _compute_and_store(key, cache, compute)
        finally:
            with _lock:
                _computing.pop(key, None)


def _compute_and_store[T](
    key: Hashable, cache: TTLCache, compute: Callable[[], T]
) -> CachedValue[T]:
    try:
        # Runs outside the lock so one slow query does not block other requests.
        value = compute()
    except DataSourceError:
        with _lock:
            previous = _last_good.get(key)
        if previous is None:
            raise
        return CachedValue(previous.value, previous.fetched_at, stale=True)

    entry = CachedValue(value, datetime.now(UTC))
    with _lock:
        cache[key] = entry
        _last_good[key] = entry
    return entry


def clear_all() -> None:
    """Empty every cache (used by tests)."""
    with _lock:
        _fresh.clear()
        _last_good.clear()
        _computing.clear()
