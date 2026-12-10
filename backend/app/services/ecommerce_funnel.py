"""Online store page: visit-to-purchase funnel, straight from Shopify Analytics (ShopifyQL).

Four steps, each counted in visits (sessions) of real people (same bot filter as Shopify admin):
visit → looked around (more than one page) → added to cart → reached checkout → completed checkout.
Can be limited to one device type (mobile, desktop, tablet). The last step ÷ visits is
Shopify's conversion rate, so it matches the Conversion rate score card. Rates are compared with
the same dates last year in points. Checked 9 Nov – 8 Dec 2026: 102,903 → 8,102 → 5,517 → 3,458
(3.36%), the same as Shopify admin.
"""

from typing import Literal

from app.cache import cached
from app.clients import shopify
from app.schemas.ecommerce import EcommerceFunnelResponse, StoreFunnelStep
from app.services import metrics
from app.services.filters import EcommerceFilters
from app.services.ga4_reports import Country
from app.services.periods import (
    ComparisonPeriods,
    build_comparison_periods,
    cache_ttl_for,
    today_in_business_timezone,
)
from app.services.sales_kpis import period_info
from app.services.shopify_reports import human_sessions
from app.services.status import data_status

# (key, field, label on the page). "browsed" = visits − bounces: visits that went past the first
# page (Shopify has no "viewed a product" count; a bounce = one page, then left).
STEPS = (
    ("visits", "sessions", "Visited the store"),
    ("browsed", "browsed", "Looked around"),
    ("cart", "sessions_with_cart_additions", "Added to cart"),
    ("checkout", "sessions_that_reached_checkout", "Started checkout"),
    ("purchase", "sessions_that_completed_checkout", "Bought"),
)


Device = Literal["all", "mobile", "desktop", "tablet"]
QUERY_FIELDS = (
    "sessions, bounces, sessions_with_cart_additions, sessions_that_reached_checkout, "
    "sessions_that_completed_checkout"
)


def get_funnel(
    filters: EcommerceFilters, device: Device = "all", country: Country = "australia"
) -> EcommerceFunnelResponse:
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    result = cached(
        ("ecommerce_funnel", periods, device, country),
        cache_ttl_for(periods.current_end),
        lambda: _fetch(periods, device, country),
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


def _query(start, end, device: Device, country: Country) -> dict[str, int]:
    # device: a fixed word from the Device list (never free text), so it is safe in the query
    where = human_sessions(country)
    if device != "all":
        where += f" AND session_device_type = '{device}'"
    rows = shopify.shopifyql(
        f"FROM sessions SHOW {QUERY_FIELDS} {where} "
        f"SINCE {start.isoformat()} UNTIL {end.isoformat()}",
        label="ecommerce_funnel",
    )
    row = {k: int(float(v or 0)) for k, v in (rows[0] if rows else {}).items()}
    sessions = row.get("sessions", 0)
    return {
        "sessions": sessions,
        "browsed": max(sessions - row.get("bounces", 0), 0),
        "sessions_with_cart_additions": row.get("sessions_with_cart_additions", 0),
        "sessions_that_reached_checkout": row.get("sessions_that_reached_checkout", 0),
        "sessions_that_completed_checkout": row.get("sessions_that_completed_checkout", 0),
    }


def _fetch(
    periods: ComparisonPeriods, device: Device, country: Country
) -> tuple[dict[str, int], dict[str, int]]:
    return (
        _query(periods.current_start, periods.current_end, device, country),
        _query(periods.previous_start, periods.previous_end, device, country),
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
