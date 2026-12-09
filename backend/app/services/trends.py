"""Trends page: monthly customers, new and returning per channel, vs the same dates last year.

Rebuilt 8 Dec 2026 (owner's choice) from the sales data (customer_transactions), like every other
page, instead of retool_reporting.customer_counts_monthly, whose salon figures left out the
Shortcuts POS salons. Since 9 Dec 2026: any dates (date picker) and Salon / Data source filters.
Rules: queries/trends/monthly.sql and docs/metrics.md.
"""

from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.trends import ChannelTrend, TrendMonth, TrendsResponse
from app.services import metrics
from app.services.filters import TrendsFilters, build_filter_sql
from app.services.freshness import SALES_TABLE, get_complete_through
from app.services.periods import ComparisonPeriods, build_comparison_periods, cache_ttl_for
from app.services.sales_kpis import period_info
from app.services.salons_monthly import add_months, is_partial
from app.services.status import data_status

CHANNELS = ("all", "salons", "online")  # fixed order for the page


def get_trends(filters: TrendsFilters) -> TrendsResponse:
    # Chosen dates vs the same dates last year, stopped at the last day the chosen sources are
    # complete (a month in progress is compared with the same days last year, never the full month)
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, get_complete_through(filters.data_source)
    )
    result = cached(
        ("trends_monthly", filters, periods),
        cache_ttl_for(periods.current_end),
        lambda: _query(filters, periods),
    )
    rows = {(r["period"], r["month"], r["channel"]): r for r in result.value}

    start_month = periods.current_start.replace(day=1)
    end_month = periods.current_end.replace(day=1)
    channels = []
    for channel in CHANNELS:
        series = []
        month = start_month
        while month <= end_month:
            now = rows.get(("current", month, channel), {})
            before = rows.get(("previous", add_months(month, -12), channel), {})
            series.append(_month(month, is_partial(month, periods), now, before))
            month = add_months(month, 1)
        channels.append(ChannelTrend(channel=channel, months=series))

    partial = any(m.to_date for m in channels[0].months)
    return TrendsResponse(
        period=period_info(periods),
        start_month=start_month,
        end_month=end_month,
        channels=channels,
        notes=[_PARTIAL_NOTE] if partial else [],
        status=data_status(result),
    )


_PARTIAL_NOTE = "Months only partly in the dates are compared with the same days last year."


def _month(month, to_date: bool, now: dict[str, Any], before: dict[str, Any]) -> TrendMonth:
    def returning(row: dict[str, Any]) -> int | None:
        if row.get("customers") is None or row.get("new_customers") is None:
            return None
        return row["customers"] - row["new_customers"]

    return TrendMonth(
        month=month,
        to_date=to_date,
        customers=metrics.kpi(now.get("customers"), before.get("customers")),
        new_customers=metrics.kpi(now.get("new_customers"), before.get("new_customers")),
        returning_customers=metrics.kpi(returning(now), returning(before)),
        new_with_contact=metrics.kpi(now.get("new_with_contact"), before.get("new_with_contact")),
    )


def _query(filters: TrendsFilters, periods: ComparisonPeriods) -> list[dict[str, Any]]:
    filter_sql, params = build_filter_sql(filters)
    sql = bq.load_sql("trends/monthly.sql").format(table=bq.table(SALES_TABLE), filters=filter_sql)
    params += [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    return bq.run_query(sql, params, label="trends_monthly")
