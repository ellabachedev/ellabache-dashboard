"""Shopify API client: only for live data that BigQuery does not have.

Runs ShopifyQL (Shopify's own analytics, the numbers shown in Shopify admin › Analytics) through the
Admin GraphQL API. Read-only use; the token comes from settings (backend/.env or Secret Manager).
"""

import logging
import threading
import time
from datetime import UTC, datetime
from typing import Any

import requests

from app.clients.bigquery import DataSourceError
from app.config import get_settings

log = logging.getLogger(__name__)

_QUERY = """
query Report($q: String!) {
  shopifyqlQuery(query: $q) { tableData { columns { name } rows } parseErrors }
}
"""
_UNAVAILABLE = "Shopify is not available right now. Please try again in a few minutes."
# ShopifyQL has its own budget (1,000 points per window); one long-range query can use all of it.
# So queries run one at a time, and a throttled query waits for the window to reset (as Shopify's
# docs say) and tries once more. Longest wait, in seconds:
_MAX_WAIT_SECONDS = 65
_one_at_a_time = threading.Lock()


def shopifyql(query: str, label: str) -> list[dict[str, Any]]:
    """Run one ShopifyQL query. Returns its rows as dicts (numbers arrive as text)."""
    with _one_at_a_time:
        payload = _post(query, label)
        wait = _throttle_wait(payload)
        if wait is not None and wait <= _MAX_WAIT_SECONDS:
            log.info("Shopify %s throttled: waiting %.0f s for the budget to reset", label, wait)
            time.sleep(wait)
            payload = _post(query, label)
    result = (payload.get("data") or {}).get("shopifyqlQuery") or {}
    if payload.get("errors") or result.get("parseErrors"):
        log.error("Shopify %s: %s %s", label, payload.get("errors"), result.get("parseErrors"))
        raise DataSourceError(_UNAVAILABLE)
    return (result.get("tableData") or {}).get("rows") or []


def _post(query: str, label: str) -> dict[str, Any]:
    settings = get_settings()
    if not settings.shopify_store or not settings.shopify_access_token:
        log.error("Shopify %s: APP_SHOPIFY_STORE / APP_SHOPIFY_ACCESS_TOKEN not set", label)
        raise DataSourceError("Shopify is not connected yet.")
    url = f"https://{settings.shopify_store}/admin/api/{settings.shopify_api_version}/graphql.json"
    try:
        response = requests.post(
            url,
            json={"query": _QUERY, "variables": {"q": query}},
            headers={"X-Shopify-Access-Token": settings.shopify_access_token},
            timeout=settings.shopify_timeout_seconds,
        )
    except requests.RequestException as err:
        log.error("Shopify %s failed: %s", label, err)
        raise DataSourceError(_UNAVAILABLE) from err
    if response.status_code != 200:
        log.error("Shopify %s: HTTP %s %s", label, response.status_code, response.text[:500])
        raise DataSourceError(_UNAVAILABLE)
    return response.json()


def _throttle_wait(payload: dict[str, Any]) -> float | None:
    """Seconds until the ShopifyQL budget resets, when Shopify throttled the query; else None.
    Shopify reports it as a THROTTLED error with cost.windowResetAt (or retryAfterSeconds)."""
    for error in payload.get("errors") or []:
        extensions = error.get("extensions") or {}
        if extensions.get("code") != "THROTTLED":
            continue
        reset = (extensions.get("cost") or {}).get("windowResetAt")
        if reset:
            seconds = (datetime.fromisoformat(reset) - datetime.now(UTC)).total_seconds()
            return max(seconds, 0) + 1
        if extensions.get("retryAfterSeconds") is not None:
            return float(extensions["retryAfterSeconds"]) + 1
        return None
    return None
