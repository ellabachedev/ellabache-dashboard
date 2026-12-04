"""Salons Year on Year page chart: customers per month of the chosen dates (all / active / inactive
salons), each against the same dates last year, like the old Looker page's three charts.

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
from app.services.freshness import SALES_TABLE
from app.services.periods import ComparisonPeriods, cache_ttl_for
from app.services.salons_summary import salon_periods
from app.services.status import data_status

# Groups returned for every month: None = all chosen salons, 'Yes' = active, 'No' = inactive.
GROUPS = {"all": None, "active": "Yes", "inactive": "No"}


def add_months(month: date, n: int) -> date:
    """First day of the month n months after `month` (n may be negative)."""
    index = month.year * 12 + month.month - 1 + n
    return date(index // 12, index % 12 + 1, 1)


def is_partial(month: date, periods: ComparisonPeriods) -> bool:
    """True when the chosen dates cover only part of this month."""
    last_day = add_months(month, 1) - timedelta(days=1)
    return periods.current_start > month or periods.current_end < last_day


def get_salons_monthly(filters: SalesFilters) -> SalonsMonthlyResponse:
    # Same dates as the score cards: stopped at the last complete salon day, vs the same dates
    # last year.
    periods = salon_periods(filters)
    result = cached(
        ("salons_monthly", filters, periods),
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
