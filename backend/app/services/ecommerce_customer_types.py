"""Online store page: new vs returning customers per month (Shopify orders in BigQuery), with and
without gift cards. Replaces Looker's GA4 "Customer Conversion" (GA4 guesses "new" from cookies).

New = first-ever purchase with Ella Baché that day (any channel), returning = bought before
(customer_type, docs/metrics.md). New customers = customers - returning customers (Looker's rule).
No conversion per customer type: no source knows which visits came from existing customers.
"""

from datetime import date, timedelta
from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.common import KpiValue
from app.schemas.ecommerce import (
    CustomerMix,
    CustomerTypeHighlight,
    CustomerTypeMonth,
    EcommerceCustomerTypesResponse,
)
from app.services import metrics
from app.services.ecommerce_monthly import latest_complete_month
from app.services.filters import EcommerceFilters
from app.services.periods import build_comparison_periods, cache_ttl_for, today_in_business_timezone
from app.services.salons_monthly import add_months
from app.services.status import data_status

TABLE = "retool_reporting.customer_transactions"
MIN_MONTHS = 13  # at least this month back to the same month last year
# Score cards: CustomerMix fields; shares and averages are compared differently from counts.
POINT_FIELDS = ("returning_share", "new_share")
CARD_FIELDS = (
    "new_customers",
    "returning_customers",
    "new_sales",
    "returning_sales",
    "new_aov",
    "returning_aov",
    "returning_share",
    "new_share",
)


def get_customer_types(filters: EcommerceFilters) -> EcommerceCustomerTypesResponse:
    end = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    ).current_end
    # Every month in the chosen dates, and at least the last 13
    first_shown = min(
        filters.start_date.replace(day=1), add_months(end.replace(day=1), -(MIN_MONTHS - 1))
    )
    start = add_months(first_shown, -12)  # a year more, for "vs last year"
    in_progress = None if latest_complete_month(end) == end.replace(day=1) else end.replace(day=1)
    ly_start, ly_end = same_days_last_year(in_progress, end)
    result = cached(
        ("ecommerce_customer_types", start, end),
        cache_ttl_for(end),
        lambda: _query(start, end, ly_start, ly_end),
    )
    months = build_months(result.value, first_shown, end.replace(day=1), in_progress)
    return EcommerceCustomerTypesResponse(
        months=months,
        highlight=build_highlight(months, latest_complete_month(end)),
        notes=[],
        status=data_status(result),
    )


def same_days_last_year(in_progress: date | None, end: date) -> tuple[date, date]:
    """1–9 Dec 2025 for "Dec 2026 to 9 Dec"; an empty range when no month is in progress."""
    if in_progress is None:
        return end + timedelta(days=1), end
    return add_months(in_progress, -12), _year_earlier(end)


def _year_earlier(day: date) -> date:
    try:
        return day.replace(year=day.year - 1)
    except ValueError:  # 29 Feb
        return day.replace(year=day.year - 1, day=28)


def _query(start: date, end: date, ly_start: date, ly_end: date) -> list[dict[str, Any]]:
    sql = bq.load_sql("ecommerce/customer_types.sql").format(table=bq.table(TABLE))
    params = [
        bq.scalar("start", "DATE", start),
        bq.scalar("end", "DATE", end),
        bq.scalar("ly_start", "DATE", ly_start),
        bq.scalar("ly_end", "DATE", ly_end),
    ]
    return bq.run_query(sql, params, label="ecommerce_customer_types")


def build_mix(row: dict[str, Any] | None, suffix: str = "") -> CustomerMix | None:
    """suffix '' = all orders, '_ex' = without gift cards."""
    if row is None:
        return None

    def get(name: str) -> float:
        return row.get(f"{name}{suffix}") or 0

    customers, returning = int(get("customers")), int(get("returning_customers"))
    new_orders, returning_orders = int(get("new_orders")), int(get("returning_orders"))
    new_sales, returning_sales = (
        round(float(get("new_sales")), 2),
        round(float(get("returning_sales")), 2),
    )
    return CustomerMix(
        new_customers=customers - returning,
        returning_customers=returning,
        new_orders=new_orders,
        returning_orders=returning_orders,
        new_sales=new_sales,
        returning_sales=returning_sales,
        total_sales=round(new_sales + returning_sales, 2),
        new_aov=metrics.safe_divide(new_sales, new_orders),
        returning_aov=metrics.safe_divide(returning_sales, returning_orders),
        returning_share=metrics.safe_divide(returning_sales, new_sales + returning_sales),
        new_share=metrics.safe_divide(new_sales, new_sales + returning_sales),
    )


def build_months(
    rows: list[dict[str, Any]], first_shown: date, last_shown: date, in_progress: date | None
) -> list[CustomerTypeMonth]:
    by_month = {r["month"]: r for r in rows if r["bucket"] == "month"}
    same_days = next((r for r in rows if r["bucket"] == "same_days_last_year"), None)
    months = []
    month = first_shown
    while month <= last_shown:
        row = by_month.get(month)
        if row is None:
            month = add_months(month, 1)
            continue
        # The month in progress is compared with the same days last year, never the full month
        last_year = same_days if month == in_progress else by_month.get(add_months(month, -12))
        months.append(
            CustomerTypeMonth(
                month=month,
                to_date=month == in_progress,
                all=build_mix(row),
                without_gift=build_mix(row, "_ex"),
                last_year_all=build_mix(last_year),
                last_year_without_gift=build_mix(last_year, "_ex"),
            )
        )
        month = add_months(month, 1)
    return months


def build_highlight(months: list[CustomerTypeMonth], month: date) -> CustomerTypeHighlight | None:
    """Score cards: the latest complete month vs the same month last year."""
    point = next((m for m in months if m.month == month), None)
    if point is None:
        return None

    def compare(now: CustomerMix, before: CustomerMix | None) -> dict[str, KpiValue]:
        values = {}
        for field in CARD_FIELDS:
            current = getattr(now, field)
            previous = getattr(before, field) if before else None
            compare_fn = metrics.points_change if field in POINT_FIELDS else metrics.kpi
            values[field] = compare_fn(current, previous)
        return values

    return CustomerTypeHighlight(
        month=month,
        all=compare(point.all, point.last_year_all),
        without_gift=compare(point.without_gift, point.last_year_without_gift),
    )
