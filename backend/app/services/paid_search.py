"""Ads page: Google Ads brand vs non-brand search, like Looker's "Paid Search Branded / Non-Branded
Revenue" charts, plus spend and return per $1 (which Looker didn't show).

Sales = GA4 purchase revenue of Paid Search visits (EB Channel Grouping), by Google Ads campaign.
Spend = Google Ads cost per campaign (BigQuery, same table and rounding as the Ads spend chart).
Both are sorted with one rule (campaign_type), so sales and spend always cover the same campaigns.
Looker's own split broke in Nov 2025 (brand sales shown as non-brand); see docs/metrics.md.
"""

import re
from collections import defaultdict
from datetime import date
from functools import partial
from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.clients import ga4
from app.schemas.ecommerce import EcommercePaidSearchResponse, PaidSearchMonth, PaidSearchTotals
from app.services import metrics
from app.services.ecommerce_ad_spend import GOOGLE_TABLE
from app.services.ecommerce_monthly import latest_complete_month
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
from app.services.salons_monthly import add_months
from app.services.status import data_status

MONTHS = 13  # the monthly charts show at least this many months, ending at the end date
TYPES = ("brand", "non_brand")
PAID_SEARCH = {
    "filter": {
        "fieldName": EB_CHANNEL,
        "stringFilter": {"value": "Paid Search", "matchType": "EXACT"},
    }
}
NOTES = [
    "Sales = Google Analytics purchase revenue from Google Ads visits, not Shopify sales.",
    "Salon (store location) and EB College campaigns are left out, like the Ads spend.",
]


def campaign_type(name: str) -> str:
    """brand, non_brand, excluded (salon store-location and EB College ads, left out of the Ads
    spend too) or unknown (GA4 has no campaign name). Brand = a campaign named "Brand", e.g.
    "Ella Bache | AU | Search | Brand Core | Purchase"; "Non-Brand" campaigns are non-brand."""
    text = name.strip().lower()
    if text in ("", "(not set)"):
        return "unknown"
    if "store location" in text or "college" in text:
        return "excluded"
    if re.search(r"non[\s-]?brand", text):
        return "non_brand"
    return "brand" if re.search(r"\bbrand\b", text) else "non_brand"


def get_paid_search(filters: EcommerceFilters) -> EcommercePaidSearchResponse:
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    end_month = periods.current_end.replace(day=1)
    months_start = min(periods.current_start.replace(day=1), add_months(end_month, -(MONTHS - 1)))
    result = cached(
        ("paid_search", periods, months_start),
        cache_ttl_for(periods.current_end),
        lambda: _fetch(periods, months_start),
    )
    sales_by_month, sales_by_period, spend_rows = result.value
    spend_by_month, spend_by_period = split_spend(spend_rows)
    return EcommercePaidSearchResponse(
        period=period_info(periods),
        totals=build_totals(sales_by_period, spend_by_period),
        unknown_sales=metrics.kpi(
            sales_by_period["current"]["unknown"], sales_by_period["previous"]["unknown"] or None
        ),
        months=build_months(sales_by_month, spend_by_month, months_start, periods.current_end),
        notes=NOTES,
        status=data_status(result),
    )


def _fetch(periods: ComparisonPeriods, months_start: date) -> tuple[dict, dict, list[dict]]:
    # The two GA4 reports and the spend query are independent: run them at the same time.
    get_monthly = partial(
        ga4.run_report,
        {
            "dateRanges": [
                {"startDate": months_start.isoformat(), "endDate": periods.current_end.isoformat()}
            ],
            "dimensions": [{"name": "yearMonth"}, {"name": "sessionGoogleAdsCampaignName"}],
            "metrics": [{"name": "purchaseRevenue"}],
            "dimensionFilter": PAID_SEARCH,
            "limit": 100000,
        },
        label="paid_search_monthly",
    )
    get_by_period = partial(
        ga4.run_report,
        {
            "dateRanges": date_ranges(periods),
            "dimensions": [{"name": "sessionGoogleAdsCampaignName"}],
            "metrics": [{"name": "purchaseRevenue"}],
            "dimensionFilter": PAID_SEARCH,
            "limit": 100000,
        },
        label="paid_search_periods",
    )
    sql = bq.load_sql("ecommerce/paid_search_spend.sql").format(google_table=bq.table(GOOGLE_TABLE))
    params = [
        bq.scalar("months_start", "DATE", months_start),
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    monthly, by_period, spend = run_together(
        get_monthly, get_by_period, partial(bq.run_query, sql, params, label="paid_search_spend")
    )
    return sales_per_month(monthly), sales_per_period(by_period), spend


def sales_per_month(rows: list[dict[str, str]]) -> dict[date, dict[str, float]]:
    """{first day of month: {campaign type: sales}} from GA4 rows (yearMonth like "202611")."""
    sales: dict[date, dict[str, float]] = defaultdict(lambda: defaultdict(float))
    for r in rows:
        month = date(int(r["yearMonth"][:4]), int(r["yearMonth"][4:]), 1)
        sales[month][campaign_type(r["sessionGoogleAdsCampaignName"])] += as_float(
            r["purchaseRevenue"]
        )
    return sales


def sales_per_period(rows: list[dict[str, str]]) -> dict[str, dict[str, float]]:
    """{"current" / "previous": {campaign type: sales}}; GA4 names each row's date range."""
    sales: dict[str, dict[str, float]] = {p: defaultdict(float) for p in ("current", "previous")}
    for r in rows:
        sales[r["dateRange"]][campaign_type(r["sessionGoogleAdsCampaignName"])] += as_float(
            r["purchaseRevenue"]
        )
    return sales


def split_spend(rows: list[dict[str, Any]]) -> tuple[dict, dict]:
    """BigQuery rows → spend per month and per period, by campaign type."""
    by_month: dict[date, dict[str, float]] = defaultdict(lambda: defaultdict(float))
    by_period: dict[str, dict[str, float]] = {
        p: defaultdict(float) for p in ("current", "previous")
    }
    for r in rows:
        kind = campaign_type(r["name"] or "")
        spend = float(r["spend"] or 0)
        if r["bucket"] == "month":
            by_month[r["month"]][kind] += spend
        else:
            by_period[r["bucket"]][kind] += spend
    return by_month, by_period


def build_totals(sales: dict, spend: dict) -> list[PaidSearchTotals]:
    totals = []
    for kind in TYPES:
        now_sales, before_sales = sales["current"][kind], sales["previous"][kind]
        now_spend, before_spend = spend["current"][kind], spend["previous"][kind]
        totals.append(
            PaidSearchTotals(
                campaign_type=kind,
                # None (not 0) last year means "no comparison" on the card
                sales=metrics.kpi(round(now_sales, 2), round(before_sales, 2) or None),
                spend=metrics.kpi(round(now_spend, 2), round(before_spend, 2) or None),
                return_per_dollar=metrics.kpi(
                    metrics.safe_divide(now_sales, now_spend),
                    metrics.safe_divide(before_sales, before_spend),
                ),
            )
        )
    return totals


def build_months(sales: dict, spend: dict, first: date, end: date) -> list[PaidSearchMonth]:
    end_month = end.replace(day=1)
    in_progress = None if latest_complete_month(end) == end_month else end_month
    months = []
    month = first
    while month <= end_month:
        s, c = sales.get(month, {}), spend.get(month, {})
        months.append(
            PaidSearchMonth(
                month=month,
                to_date=month == in_progress,
                brand_sales=round(s.get("brand", 0.0), 2),
                non_brand_sales=round(s.get("non_brand", 0.0), 2),
                unknown_sales=round(s.get("unknown", 0.0), 2),
                brand_spend=round(c.get("brand", 0.0), 2),
                non_brand_spend=round(c.get("non_brand", 0.0), 2),
                brand_return=metrics.safe_divide(s.get("brand", 0.0), c.get("brand", 0.0)),
                non_brand_return=metrics.safe_divide(
                    s.get("non_brand", 0.0), c.get("non_brand", 0.0)
                ),
            )
        )
        month = add_months(month, 1)
    return months
