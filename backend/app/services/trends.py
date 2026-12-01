"""Trends page: monthly customers, new and returning per channel, vs the same month last year."""

from datetime import date, timedelta

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.common import KpiValue
from app.schemas.trends import ChannelTrend, TrendMonth, TrendsResponse
from app.services import metrics
from app.services.periods import cache_ttl_for, today_in_business_timezone
from app.services.status import data_status

TRENDS_TABLE = "retool_reporting.customer_counts_monthly"
# Upstream source label -> channel name used by the API. Fixed order for the page.
CHANNELS: dict[str, str] = {
    "Online and Shortcuts ERP": "all",
    "Shortcuts ERP": "salons",
    "Online": "online",
}
MAX_MONTHS = 120


def get_trends(start_month: date, end_month: date) -> TrendsResponse:
    start_month, end_month = start_month.replace(day=1), end_month.replace(day=1)
    if end_month < start_month:
        raise ValueError("end_month must be on or after start_month")
    months = (end_month.year - start_month.year) * 12 + end_month.month - start_month.month + 1
    if months > MAX_MONTHS:
        raise ValueError(f"at most {MAX_MONTHS} months")

    def compute() -> list[dict]:
        sql = bq.load_sql("trends/monthly.sql").format(table=bq.table(TRENDS_TABLE))
        params = [
            bq.scalar("start_month", "DATE", start_month),
            bq.scalar("end_month", "DATE", end_month),
        ]
        return bq.run_query(sql, params, label="trends_monthly")

    # Cache time follows the last day of the end month (short while that month is still running).
    last_day = (end_month.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
    key = ("trends_monthly", start_month, end_month)
    result = cached(key, cache_ttl_for(last_day), compute)
    current_month = today_in_business_timezone().replace(day=1)

    by_channel: dict[str, list[TrendMonth]] = {name: [] for name in CHANNELS.values()}
    for row in result.value:
        channel = CHANNELS.get(row["source"])
        if channel is None:
            continue
        to_date = row["month"] >= current_month
        by_channel[channel].append(
            TrendMonth(
                month=row["month"],
                to_date=to_date,
                customers=_kpi(row, "customer_count", to_date),
                new_customers=_kpi(row, "new_customer_count", to_date),
                returning_customers=_kpi(row, "returning_customer_count", to_date),
            )
        )

    has_partial = any(m.to_date for months_ in by_channel.values() for m in months_)
    return TrendsResponse(
        start_month=start_month,
        end_month=end_month,
        channels=[ChannelTrend(channel=c, months=m) for c, m in by_channel.items()],
        notes=[_PARTIAL_NOTE] if has_partial else [],
        status=data_status(result),
    )


_PARTIAL_NOTE = (
    "This month is still in progress, so it is not compared with last year's full month."
)


def _kpi(row: dict, column: str, to_date: bool) -> KpiValue:
    """Value with last year's same month. A month still in progress gets no change (rule: never
    compare a partial month with a full one)."""
    value, previous = row.get(column), row.get(f"ly_{column}")
    if to_date:
        return KpiValue(value=value, previous=previous, change=None)
    return metrics.kpi(value, previous)
