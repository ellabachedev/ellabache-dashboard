"""Ads page: Google Ads and Meta Ads spend (BigQuery, loaded daily by Hevo), plus salon local ads
(Google "Store Location" campaigns) on their own, outside the total.

Same rules as Looker's "Channel Costs" table (queries/ecommerce/ad_spend.sql), so months match it to
the cent; Google Ads also continues after March 2026, where Looker's source stopped.
"""

from datetime import date
from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.ecommerce import AdSpendKpis, AdSpendMonth, EcommerceAdSpendResponse
from app.services import metrics
from app.services.ecommerce_monthly import latest_complete_month
from app.services.filters import EcommerceFilters
from app.services.periods import (
    ComparisonPeriods,
    build_comparison_periods,
    cache_ttl_for,
    today_in_business_timezone,
)
from app.services.sales_kpis import period_info
from app.services.salons_monthly import add_months
from app.services.status import data_status

GOOGLE_TABLE = "raw.google_ads_campaign_all_fields"
META_TABLE = "raw.ad_insights_custom_report"
MONTHS = 13  # the monthly chart shows at least this many months, ending at the end date


def get_ad_spend(filters: EcommerceFilters) -> EcommerceAdSpendResponse:
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    months_start = chart_start(periods)
    result = cached(
        ("ecommerce_ad_spend", periods, months_start),
        cache_ttl_for(periods.current_end),
        lambda: _query(periods, months_start),
    )
    return EcommerceAdSpendResponse(
        period=period_info(periods),
        kpis=build_kpis(result.value),
        months=build_months(result.value, months_start, periods.current_end),
        notes=[],
        status=data_status(result),
    )


def chart_start(periods: ComparisonPeriods) -> date:
    """First month of the chart: 13 months back from the end month, or the start month if the
    dates go back further. The chart doesn't follow the score cards' dates, so a short range still
    shows a trend."""
    end_month = periods.current_end.replace(day=1)
    return min(periods.current_start.replace(day=1), add_months(end_month, -(MONTHS - 1)))


def _sum(rows: list[dict[str, Any]], period: str, platform: str | None = None) -> float:
    return round(
        sum(
            r["spend"] or 0
            for r in rows
            if r["period"] == period and (platform is None or r["platform"] == platform)
        ),
        2,
    )


ONLINE = ("google", "meta")  # online ads: used for the returns (per $1, per order)
ALL = ("google", "meta", "salon_local")  # all ad spend: the big number


def build_kpis(rows: list[dict[str, Any]]) -> AdSpendKpis:
    def total(period: str, platforms: tuple[str, ...]) -> float:
        return round(sum(_sum(rows, period, p) for p in platforms), 2)

    def kpi(*platforms: str) -> Any:
        # None (not 0) when nothing was spent last year, so the card shows no comparison.
        return metrics.kpi(total("current", platforms), total("previous", platforms) or None)

    # all_ads = everything spent on ads (the big number); total = online ads only (Google + Meta),
    # used for the "per $1" and "per order" returns (salon local ads don't aim at online sales).
    return AdSpendKpis(
        all_ads=kpi(*ALL),
        total=kpi(*ONLINE),
        google=kpi("google"),
        meta=kpi("meta"),
        salon_local=kpi("salon_local"),
    )


def build_months(rows: list[dict[str, Any]], first: date, end: date) -> list[AdSpendMonth]:
    """One point per month from first to the end month. Last year = the same month a year before;
    for the month in progress both years stop at the same day (the query cuts them)."""
    spend: dict[tuple[str, Any, str], float] = {
        (r["period"], r["month"], r["platform"]): float(r["spend"] or 0) for r in rows
    }
    end_month = end.replace(day=1)
    in_progress = None if latest_complete_month(end) == end_month else end_month
    months = []
    month = first
    while month <= end_month:
        google = spend.get(("chart", month, "google"), 0.0)
        meta = spend.get(("chart", month, "meta"), 0.0)
        salon_local = spend.get(("chart", month, "salon_local"), 0.0)
        last_year = add_months(month, -12)
        months.append(
            AdSpendMonth(
                month=month,
                to_date=month == in_progress,
                google=google,
                meta=meta,
                salon_local=salon_local,
                total=round(google + meta, 2),
                total_last_year=round(
                    sum(spend.get(("chart_last_year", last_year, p), 0.0) for p in ONLINE), 2
                ),
                all_ads=round(google + meta + salon_local, 2),
                all_ads_last_year=round(
                    sum(spend.get(("chart_last_year", last_year, p), 0.0) for p in ALL), 2
                ),
            )
        )
        month = add_months(month, 1)
    return months


def _query(periods: ComparisonPeriods, months_start: date) -> list[dict[str, Any]]:
    sql = bq.load_sql("ecommerce/ad_spend.sql").format(
        google_table=bq.table(GOOGLE_TABLE), meta_table=bq.table(META_TABLE)
    )
    params = [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
        bq.scalar("months_start", "DATE", months_start),
        bq.scalar("months_last_year_start", "DATE", add_months(months_start, -12)),
    ]
    return bq.run_query(sql, params, label="ecommerce_ad_spend")
