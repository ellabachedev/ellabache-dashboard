"""Trends page: monthly customers, new and returning per channel, vs the same month last year.

Rebuilt 8 Dec 2026 (owner's choice) from the sales data (customer_transactions), like every other
page, instead of retool_reporting.customer_counts_monthly, whose salon figures left out the
Shortcuts POS salons. Rules: queries/trends/monthly.sql and docs/metrics.md.
"""

from datetime import date, timedelta
from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.trends import ChannelTrend, TrendMonth, TrendsResponse
from app.services import metrics
from app.services.freshness import SALES_TABLE, get_complete_through
from app.services.periods import cache_ttl_for, same_date_last_year, today_in_business_timezone
from app.services.status import data_status

CHANNELS = ("all", "salons", "online")  # fixed order for the page
MAX_MONTHS = 120


def add_months(month: date, n: int) -> date:
    """First day of the month n months after `month` (n may be negative)."""
    index = month.year * 12 + month.month - 1 + n
    return date(index // 12, index % 12 + 1, 1)


def last_day(month: date) -> date:
    return add_months(month, 1) - timedelta(days=1)


def get_trends(start_month: date, end_month: date) -> TrendsResponse:
    start_month, end_month = start_month.replace(day=1), end_month.replace(day=1)
    if end_month < start_month:
        raise ValueError("end_month must be on or after start_month")
    months = (end_month.year - start_month.year) * 12 + end_month.month - start_month.month + 1
    if months > MAX_MONTHS:
        raise ValueError(f"at most {MAX_MONTHS} months")

    # Stop at the last day every source has complete data (and never after today)
    complete = get_complete_through(()) or today_in_business_timezone()
    end_date = min(last_day(end_month), complete)
    end_month = end_date.replace(day=1)
    in_progress = end_date < last_day(end_month)
    ly_month, ly_end_date = add_months(end_month, -12), same_date_last_year(end_date)

    def compute() -> list[dict[str, Any]]:
        sql = bq.load_sql("trends/monthly.sql").format(table=bq.table(SALES_TABLE))
        params = [
            # A year before the first month, so every month has its "last year" value
            bq.scalar("window_start", "DATE", add_months(start_month, -12)),
            bq.scalar("end_date", "DATE", end_date),
            bq.scalar("ly_month", "DATE", ly_month),
            bq.scalar("ly_end_date", "DATE", ly_end_date),
        ]
        return bq.run_query(sql, params, label="trends_monthly")

    result = cached(("trends_monthly", start_month, end_date), cache_ttl_for(end_date), compute)
    rows = {(r["kind"], r["month"], r["channel"]): r for r in result.value}

    channels = []
    for channel in CHANNELS:
        series = []
        month = start_month
        while month <= end_month:
            to_date = in_progress and month == end_month
            now = rows.get(("month", month, channel), {})
            # A month in progress is compared with the same days last year, never the full month
            before = rows.get(
                ("ly_to_date", ly_month, channel)
                if to_date
                else ("month", add_months(month, -12), channel),
                {},
            )
            series.append(_month(month, to_date, now, before))
            month = add_months(month, 1)
        channels.append(ChannelTrend(channel=channel, months=series))

    return TrendsResponse(
        start_month=start_month,
        end_month=end_month,
        channels=channels,
        notes=[_PARTIAL_NOTE] if in_progress else [],
        status=data_status(result),
    )


_PARTIAL_NOTE = "This month is still in progress, so it is compared with the same days last year."


def _month(month: date, to_date: bool, now: dict[str, Any], before: dict[str, Any]) -> TrendMonth:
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
