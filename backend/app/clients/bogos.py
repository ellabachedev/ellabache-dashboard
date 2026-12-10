"""BOGOS (Shopify gift-offer app) API client: the ONLY place the app talks to BOGOS.

READ-ONLY on purpose: it only GETs the list of gift offers. It never calls the BOGOS endpoints
that work out, change or sync anything (e.g. /api-partner/products-sync-quantity).
The secret key only signs a short-lived login token; it is never logged or sent anywhere else.
"""

import base64
import hashlib
import hmac
import json
import logging
import time
from typing import Any

import requests

from app.clients.bigquery import DataSourceError
from app.config import get_settings

log = logging.getLogger(__name__)

_UNAVAILABLE = "BOGOS is not available right now. Please try again in a few minutes."
_TOKEN_SECONDS = 120


def get_gift_offers() -> list[dict[str, Any]]:
    """Every BOGOS gift offer: [{id, title, status}] (status True = switched on now)."""
    data = _get("/app/offers/gifts", label="bogos_gift_offers")
    items = data if isinstance(data, list) else (data or {}).get("data")
    if not isinstance(items, list):
        log.error("BOGOS gift offers: unexpected reply shape")
        raise DataSourceError(_UNAVAILABLE)
    return [item for item in items if isinstance(item, dict)]


def _get(path: str, label: str) -> Any:
    settings = get_settings()
    if not settings.bogos_shop or not settings.bogos_secret_key:
        log.error("BOGOS %s: BOGOS_SHOP / BOGOS_SECRET_KEY not set", label)
        raise DataSourceError("BOGOS is not connected yet.")
    headers = {
        "Authorization": f"Bearer {_token(settings.bogos_shop, settings.bogos_secret_key)}",
        "verify": settings.bogos_verify or settings.bogos_shop,
        "Accept": "application/json",
    }
    try:
        response = requests.get(
            f"{settings.bogos_api_url}{path}",
            params={"shop": settings.bogos_shop},
            headers=headers,
            timeout=settings.bogos_timeout_seconds,
        )
    except requests.RequestException as err:
        log.error("BOGOS %s failed: %s", label, type(err).__name__)
        raise DataSourceError(_UNAVAILABLE) from err
    if response.status_code != 200:
        log.error("BOGOS %s: HTTP %s", label, response.status_code)
        raise DataSourceError(_UNAVAILABLE)
    try:
        return response.json()
    except ValueError as err:
        log.error("BOGOS %s: reply is not JSON", label)
        raise DataSourceError(_UNAVAILABLE) from err


def _token(shop: str, secret: str) -> str:
    """Short-lived login token (a JWT signed with HS256), as the BOGOS docs describe."""
    header = _b64(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    payload = {"integration": shop, "exp": int(time.time()) + _TOKEN_SECONDS}
    body = _b64(json.dumps(payload, separators=(",", ":")).encode())
    signature = hmac.new(secret.encode(), f"{header}.{body}".encode(), hashlib.sha256).digest()
    return f"{header}.{body}.{_b64(signature)}"


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()
