"""Salons Year on Year page chart: customers per month (all / active / inactive salons), each
against the same dates last year, like the old Looker page's three charts.

Since 10 Dec 2026 (owner) the chart always shows the last 13 months up to the page's end date,
whatever the start date (a 30-day period gave a 2-point "trend"); the score cards keep the dates.

A month still in progress is compared with the same days last year, never with the full month
(CLAUDE.md hard rule 7): Looker compared 1–4 Dec with all of December and showed a fake −88%.
"""

from datetime import date, timedelta
from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.salons import MonthCounts, SalonMonth, SalonsMonthlyResponse
from app.services import metrics
from app.services.filters import SalesFilters, build_filter_sql
from app.services.freshness import SALES_TABLE, get_complete_through
from app.services.periods import ComparisonPeriods, build_comparison_periods, cache_ttl_for
from app.services.salons_summary import SALON_SOURCES
from app.services.status import data_status

# Month-by-month charts show this many months, ending with the month of the page's end date.
CHART_MONTHS = 13

# Groups returned for every month: None = all chosen salons, 'Yes' = active, 'No' = inactive.
GROUPS = {"all": None, "active": "Yes", "inactive": "No"}


def add_months(month: date, n: int) -> date:
    """First day of the month n months after `month` (n may be negative)."""
    index = month.year * 12 + month.month - 1 + n
    return date(index // 12, index % 12 + 1, 1)


def chart_periods(end: date, complete_through: date | None) -> ComparisonPeriods:
    """The month-by-month chart window: the last 13 months up to `end` (from the 1st of the first
    month), vs the same dates last year, stopped at the last complete day."""
    start = add_months(end.replace(day=1), -(CHART_MONTHS - 1))
    return build_comparison_periods(start, end, complete_through)


def is_partial(month: date, periods: ComparisonPeriods) -> bool:
    """True when the chosen dates cover only part of this month."""
    last_day = add_months(month, 1) - timedelta(days=1)
    return periods.current_start > month or periods.current_end < last_day


def get_salons_monthly(filters: SalesFilters) -> SalonsMonthlyResponse:
    # The last 13 months up to the end date, stopped at the last complete salon day, vs the same
    # dates last year. The other filters (state, salon, active) still apply.
    periods = chart_periods(filters.end_date, get_complete_through(SALON_SOURCES))
    # Key on the window, not the start date: every start date gives the same chart
    key_filters = filters.model_copy(update={"start_date": periods.current_start})
    result = cached(
        ("salons_monthly", key_filters, periods),
        cache_ttl_for(periods.current_end),
        lambda: _query(filters, periods),
    )
    rows = {(r["period"], r["month"], r["active_group"]): r for r in result.value}

    start_month = periods.current_start.replace(day=1)
    end_month = periods.current_end.replace(day=1)
    months = []
    month = start_month
    while month <= end_month:
        months.append(_month(month, rows, periods))
        month = add_months(month, 1)

    return SalonsMonthlyResponse(
        start_month=start_month, end_month=end_month, months=months, status=data_status(result)
    )


def _month(month: date, rows: dict, periods: ComparisonPeriods) -> SalonMonth:
    last_year = add_months(month, -12)

    def counts(group: str | None) -> MonthCounts:
        now = rows.get(("current", month, group), {})
        before = rows.get(("previous", last_year, group), {})
        return _counts(now, before)

    return SalonMonth(
        month=month,
        to_date=is_partial(month, periods),
        **{name: counts(group) for name, group in GROUPS.items()},
    )


def _counts(now: dict[str, Any], before: dict[str, Any]) -> MonthCounts:
    def new(row: dict[str, Any]) -> int | None:
        return metrics.new_customers(row.get("customers"), row.get("returning_customers"))

    return MonthCounts(
        customers=metrics.kpi(now.get("customers"), before.get("customers")),
        new_customers=metrics.kpi(new(now), new(before)),
        returning_customers=metrics.kpi(
            now.get("returning_customers"), before.get("returning_customers")
        ),
    )


def _query(filters: SalesFilters, periods: ComparisonPeriods) -> list[dict[str, Any]]:
    filter_sql, params = build_filter_sql(filters)
    sql = bq.load_sql("salons/monthly.sql").format(table=bq.table(SALES_TABLE), filters=filter_sql)
    params += [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    return bq.run_query(sql, params, label="salons_monthly")
