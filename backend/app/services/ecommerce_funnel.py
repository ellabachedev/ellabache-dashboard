"""Online store page: visit-to-purchase funnel, straight from Shopify Analytics (ShopifyQL).

Four steps, each counted in visits (sessions) of real people (same bot filter as Shopify admin):
visit → added to cart → reached checkout → completed checkout. The last step ÷ visits is
Shopify's conversion rate, so it matches the Conversion rate score card. Rates are compared with
the same dates last year in points. Checked 9 Nov – 8 Dec 2026: 102,903 → 8,102 → 5,517 → 3,458
(3.36%), the same as Shopify admin.
"""

from app.cache import cached
from app.clients import shopify
from app.schemas.ecommerce import EcommerceFunnelResponse, StoreFunnelStep
from app.services import metrics
from app.services.filters import EcommerceFilters
from app.services.periods import (
    ComparisonPeriods,
    build_comparison_periods,
    cache_ttl_for,
    today_in_business_timezone,
)
from app.services.sales_kpis import period_info
from app.services.shopify_reports import HUMAN_SESSIONS
from app.services.status import data_status

# (key, ShopifyQL field, label on the page)
STEPS = (
    ("visits", "sessions", "Visited the store"),
    ("cart", "sessions_with_cart_additions", "Added to cart"),
    ("checkout", "sessions_that_reached_checkout", "Started checkout"),
    ("purchase", "sessions_that_completed_checkout", "Bought"),
)


def get_funnel(filters: EcommerceFilters) -> EcommerceFunnelResponse:
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    result = cached(
        ("ecommerce_funnel", periods), cache_ttl_for(periods.current_end), lambda: _fetch(periods)
    )
    now, before = result.value
    steps = build_steps(now, before)
    return EcommerceFunnelResponse(
        period=period_info(periods),
        steps=steps,
        biggest_drop=biggest_drop(steps),
        notes=[],
        status=data_status(result),
    )


def _query(start, end) -> dict[str, int]:
    fields = ", ".join(field for _, field, _ in STEPS)
    rows = shopify.shopifyql(
        f"FROM sessions SHOW {fields} {HUMAN_SESSIONS} "
        f"SINCE {start.isoformat()} UNTIL {end.isoformat()}",
        label="ecommerce_funnel",
    )
    row = rows[0] if rows else {}
    return {field: int(float(row.get(field) or 0)) for _, field, _ in STEPS}


def _fetch(periods: ComparisonPeriods) -> tuple[dict[str, int], dict[str, int]]:
    return (
        _query(periods.current_start, periods.current_end),
        _query(periods.previous_start, periods.previous_end),
    )


def build_steps(now: dict[str, int], before: dict[str, int]) -> list[StoreFunnelStep]:
    visits_now, visits_before = now["sessions"], before["sessions"]
    steps = []
    previous_field = None
    for key, field, label in STEPS:
        count_now, count_before = now[field], before[field]
        of_previous = lost = lost_share = None
        if previous_field:
            prev_now, prev_before = now[previous_field], before[previous_field]
            of_previous = metrics.points_change(
                metrics.safe_divide(count_now, prev_now),
                metrics.safe_divide(count_before, prev_before),
            )
            lost = max(prev_now - count_now, 0)
            lost_share = metrics.safe_divide(lost, prev_now)
        steps.append(
            StoreFunnelStep(
                key=key,
                label=label,
                sessions=metrics.kpi(count_now, count_before or None),
                of_visits=metrics.points_change(
                    metrics.safe_divide(count_now, visits_now),
                    metrics.safe_divide(count_before, visits_before),
                ),
                of_previous=of_previous,
                lost=lost,
                lost_share=lost_share,
            )
        )
        previous_field = field
    return steps


def biggest_drop(steps: list[StoreFunnelStep]) -> str | None:
    """The step where the largest share of people leave (e.g. most never add to cart)."""
    drops = [s for s in steps if s.lost_share is not None]
    return max(drops, key=lambda s: s.lost_share).key if drops else None
