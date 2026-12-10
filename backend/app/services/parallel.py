"""Run independent data calls (GA4 reports, BigQuery queries) at the same time.

Use only for calls that do not depend on each other. Not for Shopify: ShopifyQL has a shared
budget, so its client runs queries one at a time on purpose.
"""

from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from typing import Any

_MAX_AT_ONCE = 4


def run_together(*calls: Callable[[], Any]) -> list[Any]:
    """Start every call at once; return their results in the same order.

    If a call fails, its error is raised here (after the others have finished), so the cache's
    "last good value" fallback still works.
    """
    with ThreadPoolExecutor(max_workers=min(_MAX_AT_ONCE, len(calls))) as pool:
        futures = [pool.submit(call) for call in calls]
        return [future.result() for future in futures]
