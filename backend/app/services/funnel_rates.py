"""Shared pieces for the online store visit-to-purchase funnel (Shopify ShopifyQL, sessions).

The four step counts come from Shopify's sessions data, visits by people only (the same bot filter
as Shopify admin); every rate is worked out here, once, from those counts.
"""

from datetime import date
from typing import Any

from app.clients import shopify
from app.schemas.ecommerce import FunnelRates
from app.services import metrics
from app.services.ga4_reports import Country
from app.services.shopify_reports import human_sessions

COUNT_FIELDS = {
    "visits": "sessions",
    "carts": "sessions_with_cart_additions",
    "checkouts": "sessions_that_reached_checkout",
    "purchases": "sessions_that_completed_checkout",
}


def funnel_query(
    start: date,
    end: date,
    group_by: str | None = None,
    label: str = "funnel",
    country: Country = "australia",
) -> list[dict[str, Any]]:
    """Step counts for the dates, one row per group (or one row in total)."""
    fields = ", ".join(COUNT_FIELDS.values())
    # LIMIT: Shopify returns only 1,000 rows unless asked (there are ~1,050 landing pages a month)
    group = f" GROUP BY {group_by}" if group_by else ""
    limit = " LIMIT 10000" if group_by else ""
    return shopify.shopifyql(
        f"FROM sessions SHOW {fields} {human_sessions(country)}{group} "
        f"SINCE {start.isoformat()} UNTIL {end.isoformat()}{limit}",
        label=label,
    )


def counts(row: dict[str, Any]) -> dict[str, int]:
    return {key: int(float(row.get(field) or 0)) for key, field in COUNT_FIELDS.items()}


def add_counts(rows: list[dict[str, int]]) -> dict[str, int]:
    return {key: sum(r[key] for r in rows) for key in COUNT_FIELDS}


def rates(c: dict[str, int]) -> FunnelRates:
    """Each step as a share of visits, and each step as a share of the step before."""
    div = metrics.safe_divide
    return FunnelRates(
        **c,
        cart_rate=div(c["carts"], c["visits"]),
        checkout_rate=div(c["checkouts"], c["visits"]),
        bought_rate=div(c["purchases"], c["visits"]),
        cart_to_checkout=div(c["checkouts"], c["carts"]),
        checkout_to_bought=div(c["purchases"], c["checkouts"]),
    )
