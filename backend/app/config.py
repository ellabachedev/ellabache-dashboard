"""App settings, read from environment variables prefixed APP_ (see .env.example)."""

from functools import lru_cache
from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

_REPO_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="APP_", env_file=".env", extra="ignore")

    gcp_project_id: str = "ellabache-singleview"
    bigquery_location: str = "australia-southeast1"
    # Hard cap per query. BigQuery refuses (and does not bill) anything bigger.
    max_bytes_billed: int = 5 * 1024**3
    query_timeout_seconds: float = 60.0

    # Cache times in seconds: recent days still change, closed periods do not.
    cache_ttl_recent_seconds: int = 10 * 60
    cache_ttl_closed_seconds: int = 12 * 60 * 60
    cache_ttl_reference_seconds: int = 24 * 60 * 60
    # How long the browser may reuse an API answer (Cache-Control max-age). Short on purpose.
    browser_cache_seconds: int = 60

    business_timezone: str = "Australia/Sydney"
    # Longest date range a page may ask for (keeps "same dates last year" from overlapping).
    max_range_days: int = 366

    # GA4 Data API (Ecommerce channels page). Login: the app's Google login, or a service account it
    # may borrow (impersonate) when set, e.g. one that is a Viewer in GA4. No key files.
    ga4_property_id: str = "320573631"
    ga4_impersonate_account: str = ""
    ga4_timeout_seconds: float = 30.0

    # Shopify Admin API (read-only custom app). Real values only in backend/.env or Secret Manager.
    shopify_store: str = ""
    shopify_access_token: str = ""
    shopify_api_version: str = "2025-10"
    shopify_timeout_seconds: float = 30.0

    # BOGOS gift-offer app (read-only: the app only GETs the offer list). Real values only in
    # backend/.env or Secret Manager; both APP_BOGOS_* and plain BOGOS_* names are accepted.
    bogos_shop: str = Field("", validation_alias=AliasChoices("APP_BOGOS_SHOP", "BOGOS_SHOP"))
    bogos_secret_key: str = Field(
        "", validation_alias=AliasChoices("APP_BOGOS_SECRET_KEY", "BOGOS_SECRET_KEY")
    )
    bogos_verify: str = Field("", validation_alias=AliasChoices("APP_BOGOS_VERIFY", "BOGOS_VERIFY"))
    bogos_api_url: str = "https://api.bogos.io"
    bogos_timeout_seconds: float = 20.0

    # Built React files (npm run build). Served by FastAPI when the folder exists.
    frontend_dist_dir: Path = _REPO_ROOT / "frontend" / "dist"


@lru_cache
def get_settings() -> Settings:
    return Settings()
