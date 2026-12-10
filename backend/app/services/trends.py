"""Trends page: monthly customers, new and returning per channel, vs the same dates last year.

Rebuilt 8 Dec 2026 (owner's choice) from the sales data (customer_transactions), like every other
page, instead of retool_reporting.customer_counts_monthly, whose salon figures left out the
Shortcuts POS salons. Since 9 Dec 2026: any dates (date picker) and Salon / Data source filters.
Since 10 Dec 2026 (owner): the score cards cover the chosen dates, and the chart and table always
show the last 13 months up to the end date (a 30-day period gave a 2-point "trend").
Rules: queries/trends/monthly.sql and docs/metrics.md.
"""

from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.trends import ChannelTrend, TrendCounts, TrendMonth, TrendsResponse
from app.services import metrics
from app.services.filters import TrendsFilters, build_filter_sql
from app.services.freshness import SALES_TABLE, get_complete_through
from app.services.periods import ComparisonPeriods, build_comparison_periods, cache_ttl_for
from app.services.sales_kpis import period_info
from app.services.salons_monthly import add_months, chart_periods, is_partial
from app.services.status import data_status

CHANNELS = ("all", "salons", "online")  # fixed order for the page


def get_trends(filters: TrendsFilters) -> TrendsResponse:
    # Chosen dates vs the same dates last year, stopped at the last day the chosen sources are
    # complete (a month in progress is compared with the same days last year, never the full month)
    complete_through = get_complete_through(filters.data_source)
    periods = build_comparison_periods(filters.start_date, filters.end_date, complete_through)
    chart = chart_periods(filters.end_date, complete_through)
    result = cached(
        ("trends_monthly", filters, periods, chart),
        cache_ttl_for(periods.current_end),
        lambda: _query(filters, periods, chart),
    )
    rows = {(r["period"], r["month"], r["channel"]): r for r in result.value}

    start_month = chart.current_start
    end_month = chart.current_end.replace(day=1)
    channels = []
    for channel in CHANNELS:
        series = []
        month = start_month
        while month <= end_month:
            now = rows.get(("current", month, channel), {})
            before = rows.get(("previous", add_months(month, -12), channel), {})
            series.append(_month(month, is_partial(month, chart), now, before))
            month = add_months(month, 1)
        # Whole chosen period (month = NULL rows)
        totals = _counts(
            rows.get(("current", None, channel), {}), rows.get(("previous", None, channel), {})
        )
        channels.append(ChannelTrend(channel=channel, totals=totals, months=series))

    partial = any(m.to_date for m in channels[0].months)
    return TrendsResponse(
        period=period_info(periods),
        start_month=start_month,
        end_month=end_month,
        channels=channels,
        notes=[_PARTIAL_NOTE] if partial else [],
        status=data_status(result),
    )


_PARTIAL_NOTE = "The month in progress is compared with the same days last year."


def _counts(now: dict[str, Any], before: dict[str, Any]) -> TrendCounts:
    def returning(row: dict[str, Any]) -> int | None:
        if row.get("customers") is None or row.get("new_customers") is None:
            return None
        return row["customers"] - row["new_customers"]

    return TrendCounts(
        customers=metrics.kpi(now.get("customers"), before.get("customers")),
        new_customers=metrics.kpi(now.get("new_customers"), before.get("new_customers")),
        returning_customers=metrics.kpi(returning(now), returning(before)),
        new_with_contact=metrics.kpi(now.get("new_with_contact"), before.get("new_with_contact")),
    )


def _month(month, to_date: bool, now: dict[str, Any], before: dict[str, Any]) -> TrendMonth:
    return TrendMonth(month=month, to_date=to_date, **_counts(now, before).model_dump())


def _query(
    filters: TrendsFilters, periods: ComparisonPeriods, chart: ComparisonPeriods
) -> list[dict[str, Any]]:
    filter_sql, params = build_filter_sql(filters)
    sql = bq.load_sql("trends/monthly.sql").format(table=bq.table(SALES_TABLE), filters=filter_sql)
    params += [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
        bq.scalar("chart_start", "DATE", chart.current_start),
        bq.scalar("chart_end", "DATE", chart.current_end),
        bq.scalar("chart_previous_start", "DATE", chart.previous_start),
        bq.scalar("chart_previous_end", "DATE", chart.previous_end),
    ]
    return bq.run_query(sql, params, label="trends_monthly")
