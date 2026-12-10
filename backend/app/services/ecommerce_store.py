"""Ecommerce channels page: online store totals straight from Shopify Analytics.

Sessions, orders, total sales, average order value and conversion rate are Shopify's own figures
(the same as Shopify admin › Analytics, human sessions only: see shopify_reports.py), for the dates
and the same dates last year. Shopify counts
every order, unlike GA4, so these are the official online-store numbers (docs/metrics.md).
"""

from app.cache import cached
from app.schemas.ecommerce import EcommerceStoreResponse, StoreKpis
from app.services import metrics
from app.services.filters import EcommerceFilters
from app.services.ga4_reports import Country
from app.services.periods import (
    ComparisonPeriods,
    build_comparison_periods,
    cache_ttl_for,
    today_in_business_timezone,
)
from app.services.sales_kpis import period_info
from app.services.shopify_reports import fetch_totals
from app.services.status import data_status


def get_store(filters: EcommerceFilters, country: Country = "australia") -> EcommerceStoreResponse:
    """Visits and conversion rate follow the country choice; orders and sales are all orders."""
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    result = cached(
        ("ecommerce_store", periods, country),
        cache_ttl_for(periods.current_end),
        lambda: _fetch(periods, country),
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
        # Change relative to last year, like Shopify admin (3.36% vs 3.39% = −0.9%), not in points
        conversion_rate=metrics.kpi(now["conversion_rate"], before["conversion_rate"]),
    )


def _fetch(periods: ComparisonPeriods, country: Country) -> tuple[dict, dict]:
    return (
        fetch_totals(periods.current_start, periods.current_end, "ecommerce_store", country),
        fetch_totals(periods.previous_start, periods.previous_end, "ecommerce_store", country),
    )
