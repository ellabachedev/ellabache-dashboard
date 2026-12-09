"""Ecommerce channels page: online treatment booking steps on the Shortcuts widget (GA4 Data API).

Booking conversion rate = booking success events ÷ "Book now" clicks (events, not sessions;
CLAUDE.md §4). GA4 undercounts bookings (iframe, Safari, cookie consent): the official count is the
Shortcuts "OLB" tag. Use these for where people drop off, not as the booking total.
"""

from datetime import date

from app.cache import cached
from app.clients import ga4
from app.schemas.ecommerce import BookingKpis, EcommerceBookingsResponse, FunnelStep
from app.services import metrics
from app.services.filters import EcommerceFilters
from app.services.ga4_reports import as_int, date_ranges, event_filter
from app.services.periods import (
    ComparisonPeriods,
    build_comparison_periods,
    cache_ttl_for,
    today_in_business_timezone,
)
from app.services.sales_kpis import period_info
from app.services.status import data_status

# Widget steps in the order Looker shows them. Some people reach "salon chosen" from other buttons
# on the site, so later steps can be bigger than "Book now" clicks.
STEPS = (
    ("shortcuts_booknow_click", "Book now clicked"),
    ("shortcuts_selected_salon", "Salon chosen"),
    ("shortcuts_employee_selected", "Therapist chosen"),
    ("shortcuts_services_selected", "Treatment chosen"),
    ("shortcuts_selected_date_time", "Date and time chosen"),
    ("shortcuts_booking_success", "Booked"),
)
CLICK, BOOKED = STEPS[0][0], STEPS[-1][0]

# "Book now" clicks were first tracked on 15 Jun 2026 (CLAUDE.md §5.4).
TRACKING_START = date(2026, 6, 15)
NO_HISTORY_NOTE = (
    "Booking steps were first tracked on 15 June 2026, so there is nothing to compare with "
    "last year for these dates."
)


def get_bookings(filters: EcommerceFilters) -> EcommerceBookingsResponse:
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    result = cached(
        ("ecommerce_bookings", periods),
        cache_ttl_for(periods.current_end),
        lambda: _fetch(periods),
    )
    now, before = split_counts(result.value)
    return EcommerceBookingsResponse(
        period=period_info(periods),
        kpis=build_kpis(now, before),
        steps=build_steps(now, before),
        notes=[NO_HISTORY_NOTE] if periods.previous_start < TRACKING_START else [],
        status=data_status(result),
    )


def split_counts(rows: list[dict[str, str]]) -> tuple[dict[str, int], dict[str, int]]:
    now: dict[str, int] = {}
    before: dict[str, int] = {}
    for r in rows:
        target = now if r["dateRange"] == "current" else before
        target[r["eventName"]] = target.get(r["eventName"], 0) + as_int(r["eventCount"])
    return now, before


def booking_rate(counts: dict[str, int]) -> float | None:
    """Bookings ÷ 'Book now' clicks (None when there were no clicks)."""
    return metrics.safe_divide(counts.get(BOOKED, 0), counts.get(CLICK, 0))


def build_kpis(now: dict[str, int], before: dict[str, int]) -> BookingKpis:
    # Last year = None (not 0) when nothing was tracked then, so no "vs 0 last year" is shown.
    return BookingKpis(
        clicks=metrics.kpi(now.get(CLICK, 0), before.get(CLICK) or None),
        bookings=metrics.kpi(now.get(BOOKED, 0), before.get(BOOKED) or None),
        conversion_rate=metrics.points_change(booking_rate(now), booking_rate(before)),
    )


def build_steps(now: dict[str, int], before: dict[str, int]) -> list[FunnelStep]:
    clicks = now.get(CLICK, 0)
    return [
        FunnelStep(
            key=key,
            label=label,
            count=now.get(key, 0),
            count_last_year=before.get(key, 0),
            share_of_clicks=metrics.safe_divide(now.get(key, 0), clicks),
        )
        for key, label in STEPS
    ]


def _fetch(periods: ComparisonPeriods) -> list[dict[str, str]]:
    return ga4.run_report(
        {
            "dateRanges": date_ranges(periods),
            "dimensions": [{"name": "eventName"}],
            "metrics": [{"name": "eventCount"}],
            "dimensionFilter": event_filter(*(key for key, _ in STEPS)),
        },
        label="ecommerce_bookings",
    )
