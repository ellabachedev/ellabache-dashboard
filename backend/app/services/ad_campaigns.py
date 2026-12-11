"""Ads page: one row per Google Ads and Meta Ads campaign, for the chosen dates vs last year.

Spend and the platform's own sales: BigQuery (Hevo copies of the Google Ads and Meta APIs).
Sales: Google Analytics purchase revenue (each sale counted once, to the last click), matched to
Google campaigns by campaign name and to Meta campaigns by campaign type (see ad_campaign_types).
Salon local ads (Google "Store Location") are listed as their own platform; college ads are left
out. The Google and Meta totals match the Ads spend.
"""

from collections import defaultdict
from functools import partial
from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.clients import ga4
from app.schemas.ecommerce import AdCampaignRow, EcommerceAdCampaignsResponse
from app.services.ad_campaign_rows import PERIODS, build_rows
from app.services.ecommerce_ad_spend import GOOGLE_TABLE, META_TABLE
from app.services.filters import EcommerceFilters
from app.services.ga4_reports import EB_CHANNEL, as_float, date_ranges
from app.services.parallel import run_together
from app.services.periods import (
    ComparisonPeriods,
    build_comparison_periods,
    cache_ttl_for,
    today_in_business_timezone,
)
from app.services.sales_kpis import period_info
from app.services.status import data_status

SORTS = {  # what each sortable column sorts by
    "name": lambda r: r.name.lower(),
    "spend": lambda r: r.spend.value,
    "sales": lambda r: r.sales.value,
    "return_per_dollar": lambda r: r.return_per_dollar.value,
    "platform_sales": lambda r: r.platform_sales,
}
NOTES = [
    "Sales = Google Analytics (each sale counted once, to the last ad clicked). "
    "“Platform says” = what Google Ads or Meta claim themselves; they count more generously.",
    "Meta sales are matched by campaign type (Meta's tracking tags use many name styles).",
]


def _channel(name: str) -> dict[str, Any]:
    return {
        "filter": {"fieldName": EB_CHANNEL, "stringFilter": {"value": name, "matchType": "EXACT"}}
    }


def get_ad_campaigns(
    filters: EcommerceFilters,
    sort_by: str = "spend",
    sort_dir: str = "desc",
    search: str | None = None,
    offset: int = 0,
    limit: int = 15,
    platform: str = "all",
) -> EcommerceAdCampaignsResponse:
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    result = cached(
        ("ad_campaigns", periods),
        cache_ttl_for(periods.current_end),
        lambda: _fetch(periods),
    )
    spend_rows, google_sales, meta_sales = result.value
    rows, totals = build_rows(spend_rows, google_sales, meta_sales)
    # Platform switch: only that platform's rows and totals (the cache holds both)
    if platform != "all":
        rows = [r for r in rows if r.platform == platform]
        totals = [t for t in totals if t.platform == platform]
    shown = search_rows(rows, search)
    shown = sort_rows(shown, sort_by, sort_dir)
    return EcommerceAdCampaignsResponse(
        period=period_info(periods),
        rows=shown[offset : offset + limit],
        total_rows=len(shown),
        totals=totals,
        notes=NOTES,
        status=data_status(result),
    )


def _fetch(periods: ComparisonPeriods) -> tuple[list[dict], dict, dict]:
    sql = bq.load_sql("ecommerce/ad_campaigns.sql").format(
        google_table=bq.table(GOOGLE_TABLE), meta_table=bq.table(META_TABLE)
    )
    params = [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    # Spend (BigQuery) and the two GA4 reports are independent: run them at the same time.
    spend, google, meta = run_together(
        partial(bq.run_query, sql, params, label="ad_campaigns"),
        partial(_ga4_sales, periods, "sessionGoogleAdsCampaignName", "Paid Search"),
        partial(_ga4_sales, periods, "sessionCampaignName", "Paid Social"),
    )
    return spend, google, meta


def _ga4_sales(periods: ComparisonPeriods, dimension: str, channel: str) -> dict:
    """{period: {campaign name as GA4 has it: sales}} for one GA4 channel."""
    rows = ga4.run_report(
        {
            "dateRanges": date_ranges(periods),
            "dimensions": [{"name": dimension}],
            "metrics": [{"name": "purchaseRevenue"}],
            "dimensionFilter": _channel(channel),
            "limit": 100000,
        },
        label=f"ad_campaigns_{channel}",
    )
    sales: dict[str, dict[str, float]] = {p: defaultdict(float) for p in PERIODS}
    for r in rows:
        sales[r["dateRange"]][r[dimension]] += as_float(r["purchaseRevenue"])
    return sales


def search_rows(rows: list[AdCampaignRow], search: str | None) -> list[AdCampaignRow]:
    """Campaigns whose name or type contains the search words (any case)."""
    if not search or not search.strip():
        return rows
    words = search.strip().lower()
    return [r for r in rows if words in r.name.lower() or words in r.type_label.lower()]


def sort_rows(rows: list[AdCampaignRow], sort_by: str, sort_dir: str) -> list[AdCampaignRow]:
    """Sort by a whitelisted column; empty values (e.g. no return) always go last."""
    key = SORTS.get(sort_by, SORTS["spend"])
    filled = [r for r in rows if key(r) is not None]
    empty = [r for r in rows if key(r) is None]
    return sorted(filled, key=key, reverse=sort_dir == "desc") + empty
