"""Ecommerce channels page: online treatment booking steps on the Shortcuts widget (GA4 Data API).

Booking conversion rate = booking success events ÷ "Book now" clicks (events, not sessions;
CLAUDE.md §4). GA4 undercounts bookings (iframe, Safari, cookie consent): the official count is the
Shortcuts "OLB" tag. Use these for where people drop off, not as the booking total.
"""

from datetime import date

from app.cache import cached
from app.clients import ga4
from app.schemas.ecommerce import (
    BookingKpis,
    BookNowButton,
    EcommerceBookingsResponse,
    FunnelStep,
)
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

# Booking steps grouped like Looker's "Booking events" chart (owner, 10 Dec 2026):
# (key, label, booking-widget events, website-button events). People start either in the
# Shortcuts booking widget or from a "Book now" / salon button on the website, so the first two
# steps add both.
# Website-button events exist from 17 Sep 2026 (CLAUDE.md §5.5).
STEPS: tuple[tuple[str, str, tuple[str, ...], tuple[str, ...]], ...] = (
    (
        "shortcuts_booknow_click",
        "All Book now clicks",
        ("shortcuts_booknow_click",),
        (
            "website_booknow_PDP_treatment",
            "website_booknow_all_treatment",
            "book_now_treatment_detail",
            "book_now_more_treatments",
            "book_now_nearest_salons",
            "book_now_salon_map",
            "book_now_treatment_detail_sticky",
            "book_now_treatment_listing",
        ),
    ),
    (
        "shortcuts_selected_salon",
        "Salon chosen",
        ("shortcuts_selected_salon",),
        ("website_booknow_salon_selection",),
    ),
    ("shortcuts_employee_selected", "Therapist chosen", ("shortcuts_employee_selected",), ()),
    ("shortcuts_services_selected", "Treatment chosen", ("shortcuts_services_selected",), ()),
    ("shortcuts_selected_date_time", "Date and time chosen", ("shortcuts_selected_date_time",), ()),
    ("shortcuts_booking_success", "Booked", ("shortcuts_booking_success",), ()),
)
# Plain names for every place people can press "Book now" (step 1), to see which ones are used.
BUTTON_NAMES = {
    "shortcuts_booknow_click": "Booking widget button",
    "book_now_treatment_listing": "Treatment listing page",
    "book_now_treatment_detail": "Treatment detail page",
    "book_now_treatment_detail_sticky": "Treatment detail page (sticky bar)",
    "website_booknow_all_treatment": "All treatments page",
    "website_booknow_PDP_treatment": "Treatment product page",
    "book_now_nearest_salons": "Nearest salons",
    "book_now_more_treatments": "More treatments section",
    "book_now_salon_map": "Salon map",
}
ALL_EVENTS = tuple(e for _, _, widget, website in STEPS for e in (*widget, *website))
# The booking conversion rate stays widget clicks → bookings (CLAUDE.md §4).
CLICK, BOOKED = "shortcuts_booknow_click", "shortcuts_booking_success"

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
        buttons=build_buttons(now),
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


def build_buttons(now: dict[str, int]) -> list[BookNowButton]:
    """Every Book now button with its clicks and share of all Book now clicks, most used first.
    Buttons with 0 clicks stay in, so unused features show up."""
    total = sum(now.get(event, 0) for event in BUTTON_NAMES)
    buttons = [
        BookNowButton(
            key=event,
            label=label,
            clicks=now.get(event, 0),
            share=metrics.safe_divide(now.get(event, 0), total),
        )
        for event, label in BUTTON_NAMES.items()
    ]
    return sorted(buttons, key=lambda b: (-b.clicks, b.label))


def _total(counts: dict[str, int], events: tuple[str, ...]) -> int:
    return sum(counts.get(e, 0) for e in events)


def build_steps(now: dict[str, int], before: dict[str, int]) -> list[FunnelStep]:
    """Each step = widget + website-button events, with its drop-off:
    lost = step before − this step (never below 0); shares are of the first step (all Book now)."""
    first = _total(now, (*STEPS[0][2], *STEPS[0][3]))
    steps = []
    previous: int | None = None
    for key, label, widget_events, website_events in STEPS:
        widget, website = _total(now, widget_events), _total(now, website_events)
        count = widget + website
        lost = None if previous is None else max(previous - count, 0)
        steps.append(
            FunnelStep(
                key=key,
                label=label,
                count=count,
                widget_count=widget,
                website_count=website,
                count_last_year=_total(before, (*widget_events, *website_events)),
                share_of_clicks=metrics.safe_divide(count, first),
                lost=lost,
                lost_share=None if lost is None else metrics.safe_divide(lost, previous),
            )
        )
        previous = count
    return steps


def _fetch(periods: ComparisonPeriods) -> list[dict[str, str]]:
    return ga4.run_report(
        {
            "dateRanges": date_ranges(periods),
            "dimensions": [{"name": "eventName"}],
            "metrics": [{"name": "eventCount"}],
            "dimensionFilter": event_filter(*ALL_EVENTS),
        },
        label="ecommerce_bookings",
    )
