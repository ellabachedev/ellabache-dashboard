"""GA4 Data API client: the ONLY place the GA4 Data API is called.

Read-only (analytics.readonly). Login = the app's Google login (Cloud Run service account), or a
service account it borrows when APP_GA4_IMPERSONATE_ACCOUNT is set. No key files.
"""

import logging
from functools import lru_cache
from typing import Any

import google.auth
import requests
from google.auth import exceptions as auth_errors
from google.auth import impersonated_credentials
from google.auth.transport.requests import AuthorizedSession

from app.clients.bigquery import DataSourceError
from app.config import get_settings

log = logging.getLogger(__name__)

_SCOPE = "https://www.googleapis.com/auth/analytics.readonly"
_URL = "https://analyticsdata.googleapis.com/v1beta/properties/{property_id}:runReport"
_UNAVAILABLE = "Google Analytics is not available right now. Please try again in a few minutes."


@lru_cache
def _session() -> AuthorizedSession:
    settings = get_settings()
    if settings.ga4_impersonate_account:
        source, _ = google.auth.default()
        credentials = impersonated_credentials.Credentials(
            source_credentials=source,
            target_principal=settings.ga4_impersonate_account,
            target_scopes=[_SCOPE],
        )
    else:
        credentials, _ = google.auth.default(scopes=[_SCOPE])
    return AuthorizedSession(credentials)


def run_report(body: dict[str, Any], label: str) -> list[dict[str, str]]:
    """Run one GA4 report. Returns one dict per row: {dimension or metric name: value as text}.

    With two named date ranges GA4 adds a "dateRange" column holding the range's name.
    """
    settings = get_settings()
    url = _URL.format(property_id=settings.ga4_property_id)
    try:
        response = _session().post(url, json=body, timeout=settings.ga4_timeout_seconds)
    except (requests.RequestException, auth_errors.GoogleAuthError) as err:
        log.error("GA4 report %s failed: %s", label, err)
        raise DataSourceError(_UNAVAILABLE) from err
    if response.status_code != 200:
        log.error("GA4 report %s: HTTP %s %s", label, response.status_code, response.text[:500])
        raise DataSourceError(_UNAVAILABLE)
    return parse_rows(response.json())


def parse_rows(payload: dict[str, Any]) -> list[dict[str, str]]:
    """Turn GA4's header + value lists into simple dicts."""
    dimensions = [h["name"] for h in payload.get("dimensionHeaders", [])]
    metrics = [h["name"] for h in payload.get("metricHeaders", [])]
    rows = []
    for row in payload.get("rows", []):
        values = [v.get("value", "") for v in row.get("dimensionValues", [])]
        values += [v.get("value", "") for v in row.get("metricValues", [])]
        rows.append(dict(zip(dimensions + metrics, values, strict=True)))
    return rows
