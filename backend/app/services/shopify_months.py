"""Month-by-month ShopifyQL rows, cached so finished months are not fetched again.

ShopifyQL allows 1,000 points a minute and charges per field per day (visits by month for a
year ~264 points, the 13-month funnel ~390; measured 10 Dec 2026). Finished months never change,
so a range is fetched in two parts:
- the finished months (up to the end of the month before the end date): cached for hours, and the
  same cache entry serves any end date in the same month;
- the end date's month so far: small and cached briefly (its data is still arriving).
"""

from collections.abc import Callable, Hashable
from datetime import date, timedelta
from typing import Any

from app.cache import CachedValue, cached
from app.services.periods import cache_ttl_for

Rows = list[dict[str, Any]]


def monthly_rows(
    key: Hashable, start: date, end: date, fetch: Callable[[date, date], Rows]
) -> CachedValue[Rows]:
    """fetch(start, end) -> rows grouped by month. Returns all rows; fetched_at / stale are those
    of the newest part (the one that changes)."""
    month_start = end.replace(day=1)
    parts: list[CachedValue[Rows]] = []
    finished_end = month_start - timedelta(days=1)
    if start <= finished_end:
        parts.append(
            cached(
                (key, "finished", start, finished_end),
                cache_ttl_for(finished_end),
                lambda: fetch(start, finished_end),
            )
        )
    first = max(start, month_start)
    parts.append(cached((key, "month", first, end), cache_ttl_for(end), lambda: fetch(first, end)))
    return CachedValue(
        value=[row for part in parts for row in part.value],
        fetched_at=parts[-1].fetched_at,
        stale=any(part.stale for part in parts),
    )
