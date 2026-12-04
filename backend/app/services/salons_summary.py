"""Salons Year on Year page: customers, new and returning per salon, with the same dates last year.

Rules reproduce retool_reporting.salons_data_yoy (docs/metrics.md). Aggregates only.
"""

from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.salons import SalonCounts, SalonRow, SalonsSummaryResponse
from app.services import metrics
from app.services.filters import SalesFilters, build_filter_sql
from app.services.freshness import SALES_TABLE, get_complete_through
from app.services.periods import ComparisonPeriods, build_comparison_periods, cache_ttl_for
from app.services.sales_kpis import period_info
from app.services.status import data_status

# The page covers salon sales only; this also decides which sources must be complete.
SALON_SOURCES = ("Shortcuts Enterprise", "Shortcuts POS")


def get_salons_summary(filters: SalesFilters) -> SalonsSummaryResponse:
    periods = salon_periods(filters)
    result = cached(
        ("salons_summary", filters, periods),
        cache_ttl_for(periods.current_end),
        lambda: _query(filters, periods),
    )
    # rows by (level, salon, active) -> {period: row}
    groups: dict[tuple, dict[str, dict]] = {}
    for row in result.value:
        key = (row["level"], row["salon_label"], row["active_label"])
        groups.setdefault(key, {})[row["period"]] = row

    def counts_for(key: tuple) -> SalonCounts | None:
        by_period = groups.get(key)
        return _counts(by_period) if by_period else None

    salons = [
        SalonRow(salon=salon, active=active, **_counts(by_period).model_dump())
        for (level, salon, active), by_period in groups.items()
        if level == "salon" and "current" in by_period
    ]
    salons.sort(key=lambda row: -(row.customers.value or 0))

    return SalonsSummaryResponse(
        period=period_info(periods),
        total=counts_for(("all", None, None)) or _counts({}),
        active=counts_for(("status", None, "Yes")),
        inactive=counts_for(("status", None, "No")),
        salons=salons,
        notes=[],
        status=data_status(result),
    )


def salon_periods(filters: SalesFilters) -> ComparisonPeriods:
    """Chosen dates vs the same dates last year, stopped at the last day salon data is complete."""
    complete_through = get_complete_through(SALON_SOURCES)
    return build_comparison_periods(filters.start_date, filters.end_date, complete_through)


def _counts(by_period: dict[str, dict[str, Any]]) -> SalonCounts:
    now, before = by_period.get("current", {}), by_period.get("previous", {})

    def kpi(field: str) -> Any:
        return metrics.kpi(now.get(field), before.get(field))

    return SalonCounts(
        customers=kpi("customers"),
        returning_customers=kpi("returning_customers"),
        new_customers=metrics.kpi(
            metrics.new_customers(now.get("customers"), now.get("returning_customers")),
            metrics.new_customers(before.get("customers"), before.get("returning_customers")),
        ),
        new_with_contact=metrics.kpi(
            metrics.new_customers(now.get("contact_customers"), now.get("contact_returning")),
            metrics.new_customers(before.get("contact_customers"), before.get("contact_returning")),
        ),
    )


def _query(filters: SalesFilters, periods: ComparisonPeriods) -> list[dict[str, Any]]:
    filter_sql, params = build_filter_sql(filters)
    sql = bq.load_sql("salons/summary.sql").format(table=bq.table(SALES_TABLE), filters=filter_sql)
    params += [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    return bq.run_query(sql, params, label="salons_summary")
