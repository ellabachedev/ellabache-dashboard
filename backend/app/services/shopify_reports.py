"""ShopifyQL queries for the online store numbers, shared by the score cards and Month by month.

Two queries, because Shopify only allows the bot filter on the sessions data:
- sales:    orders, total sales, average order value (FROM sales)
- sessions: sessions and conversion rate of human visits only (FROM sessions + bot filter),
            the same filter as Shopify admin's own reports, so the conversion rate matches it
            (9 Nov – 8 Dec 2026: 3.36%; without the filter 2.45%, 31% of sessions were bots).
Shopify's conversion rate = sessions that completed checkout ÷ sessions (not orders ÷ sessions).
Shopify flags bots only from about Oct 2025; earlier months are the same with or without it.
Visits can be limited to Australia (session_country_code = 'AU'): Jul–Sep 2026 had ~250K a month of
bot visits from Singapore that Shopify did not flag (Nov 2026 Australia: 98,552 visits, 3.48%).
Sales and orders are never limited by country (Shopify's sales data has no visitor country).
"""

from datetime import date
from typing import Any

from app.clients import shopify
from app.services.ga4_reports import Country

FIELDS = ("sessions", "orders", "total_sales", "average_order_value", "conversion_rate")
SALES_FIELDS = "orders, total_sales, average_order_value"
SESSION_FIELDS = "sessions, conversion_rate"
# Shopify admin's default for sessions reports: people, not bots, with real browser activity
HUMAN_SESSIONS = "WHERE human_or_bot_session = 'human' AND session_browser_activity IN ('detected')"
COUNTRY_FILTERS = {"australia": " AND session_country_code = 'AU'", "all": ""}


def human_sessions(country: Country = "australia") -> str:
    """The WHERE part for visits by people, in Australia or anywhere (country is a fixed word)."""
    return HUMAN_SESSIONS + COUNTRY_FILTERS[country]


def sales_query(start: date, end: date, by_month: bool = False) -> str:
    group = " GROUP BY month" if by_month else ""
    return (
        f"FROM sales SHOW {SALES_FIELDS}{group} SINCE {start.isoformat()} UNTIL {end.isoformat()}"
    )


def sessions_query(
    start: date, end: date, by_month: bool = False, country: Country = "australia"
) -> str:
    group = " GROUP BY month" if by_month else ""
    return (
        f"FROM sessions SHOW {SESSION_FIELDS} {human_sessions(country)}{group} "
        f"SINCE {start.isoformat()} UNTIL {end.isoformat()}"
    )


def fetch_totals(
    start: date, end: date, label: str, country: Country = "australia"
) -> dict[str, float | None]:
    """Totals for the dates (both days included, Sydney time = the store's)."""
    sales = shopify.shopifyql(sales_query(start, end), label=f"{label}_sales")
    sessions = shopify.shopifyql(
        sessions_query(start, end, country=country), label=f"{label}_sessions"
    )
    row = {**(sales[0] if sales else {}), **(sessions[0] if sessions else {})}
    return {field: _number(row.get(field)) for field in FIELDS}


def fetch_monthly(
    start: date, end: date, label: str, country: Country = "australia"
) -> list[dict[str, Any]]:
    """One row per month with all FIELDS (Shopify sends months in no fixed order)."""
    sales = shopify.shopifyql(sales_query(start, end, by_month=True), label=f"{label}_sales")
    sessions = shopify.shopifyql(
        sessions_query(start, end, by_month=True, country=country), label=f"{label}_sessions"
    )
    merged: dict[str, dict[str, Any]] = {}
    for row in [*sales, *sessions]:
        merged.setdefault(str(row["month"])[:10], {}).update(row)
    return [{**row, "month": month} for month, row in merged.items()]


def _number(value: str | None) -> float | None:
    return None if value in (None, "") else float(value)
