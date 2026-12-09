"""Ecommerce channels page: Google Ads and Meta Ads spend (BigQuery, loaded daily by Hevo).

Same rules as Looker's "Channel Costs" table (queries/ecommerce/ad_spend.sql), so months match it to
the cent; Google Ads also continues after March 2026, where Looker's source stopped.
"""

from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.ecommerce import AdSpendKpis, AdSpendMonth, EcommerceAdSpendResponse
from app.services import metrics
from app.services.filters import EcommerceFilters
from app.services.periods import (
    ComparisonPeriods,
    build_comparison_periods,
    cache_ttl_for,
    today_in_business_timezone,
)
from app.services.sales_kpis import period_info
from app.services.salons_monthly import add_months, is_partial
from app.services.status import data_status

GOOGLE_TABLE = "raw.google_ads_campaign_all_fields"
META_TABLE = "raw.ad_insights_custom_report"


def get_ad_spend(filters: EcommerceFilters) -> EcommerceAdSpendResponse:
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    result = cached(
        ("ecommerce_ad_spend", periods),
        cache_ttl_for(periods.current_end),
        lambda: _query(periods),
    )
    return EcommerceAdSpendResponse(
        period=period_info(periods),
        kpis=build_kpis(result.value),
        months=build_months(result.value, periods),
        notes=[],
        status=data_status(result),
    )


def _sum(rows: list[dict[str, Any]], period: str, platform: str | None = None) -> float:
    return round(
        sum(
            r["spend"] or 0
            for r in rows
            if r["period"] == period and (platform is None or r["platform"] == platform)
        ),
        2,
    )


def build_kpis(rows: list[dict[str, Any]]) -> AdSpendKpis:
    def kpi(platform: str | None) -> Any:
        # None (not 0) when nothing was spent last year, so the card shows no comparison.
        return metrics.kpi(
            _sum(rows, "current", platform), _sum(rows, "previous", platform) or None
        )

    return AdSpendKpis(total=kpi(None), google=kpi("google"), meta=kpi("meta"))


def build_months(rows: list[dict[str, Any]], periods: ComparisonPeriods) -> list[AdSpendMonth]:
    spend: dict[tuple[str, Any, str], float] = {
        (r["period"], r["month"], r["platform"]): float(r["spend"] or 0) for r in rows
    }
    months = []
    month = periods.current_start.replace(day=1)
    while month <= periods.current_end.replace(day=1):
        google = spend.get(("current", month, "google"), 0.0)
        meta = spend.get(("current", month, "meta"), 0.0)
        last_year = add_months(month, -12)
        months.append(
            AdSpendMonth(
                month=month,
                to_date=is_partial(month, periods),
                google=google,
                meta=meta,
                total=round(google + meta, 2),
                total_last_year=round(
                    spend.get(("previous", last_year, "google"), 0.0)
                    + spend.get(("previous", last_year, "meta"), 0.0),
                    2,
                ),
            )
        )
        month = add_months(month, 1)
    return months


def _query(periods: ComparisonPeriods) -> list[dict[str, Any]]:
    sql = bq.load_sql("ecommerce/ad_spend.sql").format(
        google_table=bq.table(GOOGLE_TABLE), meta_table=bq.table(META_TABLE)
    )
    params = [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    return bq.run_query(sql, params, label="ecommerce_ad_spend")
