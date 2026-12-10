"""Online store page: Shopify revenue, orders, average order value and conversion rate per month,
for every year in the chosen dates, and at least the end date's year and the two before (like
Looker's "Ecommerce Performance").

ShopifyQL queries (GROUP BY month, see shopify_reports.py) per year, each cached on its own:
ShopifyQL allows 1,000 points a minute and a year costs ~260, so past years (which no longer
change) are kept for hours and reused for any date range; only the current year is fetched again.
"""

from datetime import date
from typing import Any

from app.cache import cached
from app.schemas.common import KpiValue
from app.schemas.ecommerce import EcommerceMonthlyResponse, MonthHighlight, MonthValues, YearLine
from app.services import metrics
from app.services.filters import EcommerceFilters
from app.services.ga4_reports import Country
from app.services.periods import build_comparison_periods, cache_ttl_for, today_in_business_timezone
from app.services.salons_monthly import add_months
from app.services.shopify_reports import FIELDS, fetch_monthly
from app.services.status import data_status

YEARS = 3  # at least this many years, so a short range still shows two years back
HIGHLIGHT_METRICS = ("total_sales", "orders", "average_order_value", "conversion_rate")


def get_monthly(
    filters: EcommerceFilters, country: Country = "australia"
) -> EcommerceMonthlyResponse:
    """Visits and conversion rate follow the country choice; sales and orders are all orders."""
    # Same end date as the score cards (stopped at the last complete day).
    end = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    ).current_end
    first_year = min(filters.start_date.year, end.year - YEARS + 1)
    by_month: dict[date, dict[str, float | None]] = {}
    any_stale = False
    for year in range(first_year, end.year + 1):
        # A past year is complete; the end date's year runs to the end date
        year_end = end if year == end.year else date(year, 12, 31)
        result = cached(
            ("ecommerce_monthly", year, year_end, country),
            cache_ttl_for(year_end),
            lambda y=year, e=year_end: _fetch(date(y, 1, 1), e, country),
        )
        by_month.update(parse_rows(result.value))
        any_stale = any_stale or result.stale
    # "Updated …" = the newest year (the one that changes); "may be out of date" if any year is
    return EcommerceMonthlyResponse(
        years=build_years(by_month, first_year, end),
        highlights=build_highlights(by_month, end),
        notes=[],
        status=data_status(result).model_copy(update={"stale": any_stale}),
    )


def _fetch(start: date, end: date, country: Country) -> list[dict[str, Any]]:
    return fetch_monthly(start, end, "ecommerce_monthly", country)


def parse_rows(rows: list[dict[str, Any]]) -> dict[date, dict[str, float | None]]:
    """{first day of month: {field: number}}; Shopify sends the months in no fixed order."""
    parsed = {}
    for row in rows:
        month = date.fromisoformat(str(row["month"])[:10])
        parsed[month] = {f: None if row.get(f) in (None, "") else float(row[f]) for f in FIELDS}
    return parsed


def build_years(by_month: dict[date, dict], first_year: int, end: date) -> list[YearLine]:
    # The end date's month is "to date" unless the end date is its last day.
    end_month = end.replace(day=1)
    in_progress = None if latest_complete_month(end) == end_month else end_month
    years = []
    for year in range(first_year, end.year + 1):
        months = [
            MonthValues(
                month=m, to_date=date(year, m, 1) == in_progress, **by_month[date(year, m, 1)]
            )
            for m in range(1, 13)
            if date(year, m, 1) in by_month
        ]
        years.append(YearLine(year=year, months=months))
    return years


def latest_complete_month(end: date) -> date:
    """The last month fully inside the dates: the end month if it ends on its last day."""
    next_month = add_months(end.replace(day=1), 1)
    return (
        end.replace(day=1) if (next_month - end).days == 1 else add_months(end.replace(day=1), -1)
    )


def build_highlights(by_month: dict[date, dict], end: date) -> list[MonthHighlight]:
    """Latest complete month vs the same month last year, per metric (relative, like Shopify)."""
    month = latest_complete_month(end)
    now, before = by_month.get(month, {}), by_month.get(add_months(month, -12), {})
    highlights = []
    for metric in HIGHLIGHT_METRICS:
        value: KpiValue = metrics.kpi(now.get(metric), before.get(metric))
        highlights.append(MonthHighlight(metric=metric, month=month, value=value))
    return highlights
