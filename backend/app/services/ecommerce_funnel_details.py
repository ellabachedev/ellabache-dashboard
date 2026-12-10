"""Online store page, "Visit to purchase" details: step rates per month, and the
funnel by device, traffic source and landing page. Shopify ShopifyQL (sessions, people only).

Seven small queries (3 splits × this year and last year, plus 13 months), cached together.
Jul–Sep 2026 visits include ~250K a month of bot visits from Singapore that Shopify did not catch,
so add-to-cart per visit dips then; the later steps (cart → checkout → bought) are not affected.
"""

from datetime import date

from app.cache import cached
from app.schemas.ecommerce import EcommerceFunnelDetailsResponse, FunnelMonth
from app.services.ecommerce_monthly import latest_complete_month
from app.services.filters import EcommerceFilters
from app.services.funnel_groups import DIMENSIONS, build_group, merge
from app.services.funnel_rates import counts, funnel_query, rates
from app.services.ga4_reports import Country
from app.services.periods import (
    ComparisonPeriods,
    build_comparison_periods,
    cache_ttl_for,
    today_in_business_timezone,
)
from app.services.sales_kpis import period_info
from app.services.salons_monthly import add_months
from app.services.shopify_months import monthly_rows
from app.services.status import data_status

MONTHS = 13
NOTES = [
    "Jul–Sep 2026 include extra bot visits from Singapore, so “Added to cart” per visit dips "
    "in those months; the later steps are not affected.",
]


def get_funnel_details(
    filters: EcommerceFilters, country: Country = "australia"
) -> EcommerceFunnelDetailsResponse:
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    result = cached(
        ("ecommerce_funnel_details", periods, country),
        cache_ttl_for(periods.current_end),
        lambda: _fetch(periods, country),
    )
    splits, first, end = result.value
    months = _months(first, end, country)
    groups = {}
    for key, title, _, names in DIMENSIONS:
        now, before = splits[key]
        groups[key] = build_group(key, title, names, now, before)
    return EcommerceFunnelDetailsResponse(
        period=period_info(periods),
        groups=list(groups.values()),
        months=build_months(months.value, periods.current_end),
        # The bot note only matters when every country is counted
        notes=NOTES if country == "all" else [],
        status=data_status(result),
    )


def _fetch(periods: ComparisonPeriods, country: Country):
    splits = {}
    for key, _, dimension, names in DIMENSIONS:
        splits[key] = tuple(
            merge(funnel_query(start, end, dimension, f"funnel_{key}", country), dimension, names)
            for start, end in (
                (periods.current_start, periods.current_end),
                (periods.previous_start, periods.previous_end),
            )
        )
    end = periods.current_end
    first = add_months(end.replace(day=1), -(MONTHS - 1))
    return splits, first, end


def _months(first: date, end: date, country: Country):
    """The 13 months, finished months cached for hours (shopify_months.py)."""
    return monthly_rows(
        ("funnel_months", country),
        first,
        end,
        lambda s, e: funnel_query(s, e, "month", "funnel_months", country),
    )


def build_months(rows: list[dict], end: date) -> list[FunnelMonth]:
    in_progress = None if latest_complete_month(end) == end.replace(day=1) else end.replace(day=1)
    months = [
        FunnelMonth(
            month=(m := date.fromisoformat(str(r["month"])[:10])),
            to_date=m == in_progress,
            rates=rates(counts(r)),
        )
        for r in rows
    ]
    return sorted(months, key=lambda m: m.month)
