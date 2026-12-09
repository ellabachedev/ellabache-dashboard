"""Ecommerce channels page: online store totals straight from Shopify Analytics.

Sessions, orders, total sales, average order value and conversion rate are Shopify's own figures
(the same as Shopify admin › Analytics), for the dates and the same dates last year. Shopify counts
every order, unlike GA4, so these are the official online-store numbers (docs/metrics.md).
"""

from datetime import date

from app.cache import cached
from app.clients import shopify
from app.schemas.ecommerce import EcommerceStoreResponse, StoreKpis
from app.services import metrics
from app.services.filters import EcommerceFilters
from app.services.periods import (
    ComparisonPeriods,
    build_comparison_periods,
    cache_ttl_for,
    today_in_business_timezone,
)
from app.services.sales_kpis import period_info
from app.services.status import data_status

FIELDS = ("sessions", "orders", "total_sales", "average_order_value", "conversion_rate")


def get_store(filters: EcommerceFilters) -> EcommerceStoreResponse:
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    result = cached(
        ("ecommerce_store", periods), cache_ttl_for(periods.current_end), lambda: _fetch(periods)
    )
    now, before = result.value
    return EcommerceStoreResponse(
        period=period_info(periods),
        kpis=build_kpis(now, before),
        notes=[],
        status=data_status(result),
    )


def build_kpis(now: dict[str, float | None], before: dict[str, float | None]) -> StoreKpis:
    return StoreKpis(
        sessions=metrics.kpi(now["sessions"], before["sessions"]),
        orders=metrics.kpi(now["orders"], before["orders"]),
        total_sales=metrics.kpi(now["total_sales"], before["total_sales"]),
        average_order_value=metrics.kpi(now["average_order_value"], before["average_order_value"]),
        # A rate is compared in points (2.4% → 2.1% = −0.3 points), not as a percent change.
        conversion_rate=metrics.points_change(now["conversion_rate"], before["conversion_rate"]),
    )


def _fetch(periods: ComparisonPeriods) -> tuple[dict, dict]:
    return (
        _totals(periods.current_start, periods.current_end),
        _totals(periods.previous_start, periods.previous_end),
    )


def shopifyql_for(start: date, end: date) -> str:
    """One ShopifyQL query for the dates (both days included, Sydney time = the store's)."""
    return (
        "FROM sales, sessions SHOW orders, total_sales, average_order_value, sessions, "
        f"conversion_rate SINCE {start.isoformat()} UNTIL {end.isoformat()}"
    )


def _totals(start: date, end: date) -> dict[str, float | None]:
    rows = shopify.shopifyql(shopifyql_for(start, end), label="ecommerce_store")
    row = rows[0] if rows else {}
    return {field: _number(row.get(field)) for field in FIELDS}


def _number(value: str | None) -> float | None:
    return None if value in (None, "") else float(value)
