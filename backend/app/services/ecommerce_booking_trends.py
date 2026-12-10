"""Online store page: online treatment bookings per month and by channel (GA4 Data API), like
Looker's "Online Treatment Booking CR% - GA4" chart and its two channel donuts.

Booking rate = bookings ÷ booking-widget "Book now" clicks (CLAUDE.md §4, the score card's rate).
Looker's CR% divides by every Book now event, website buttons included; those only exist from
17 Sep 2026, so Looker's line falls from then on without fewer bookings (CLAUDE.md §5.5). Both rates
are returned; the page charts the widget rate and shows Looker's in the hover.
Months start in Jul 2026: clicks were first tracked on 15 Jun 2026, so June looks too good (§5.4).
"""

from collections import defaultdict
from datetime import date
from functools import partial

from app.cache import cached
from app.clients import ga4
from app.schemas.ecommerce import BookingChannel, BookingMonth, EcommerceBookingTrendsResponse
from app.services import metrics
from app.services.ecommerce_bookings import BOOKED, CLICK, STEPS
from app.services.ecommerce_monthly import latest_complete_month
from app.services.filters import EcommerceFilters
from app.services.ga4_reports import EB_CHANNEL, as_int, event_filter
from app.services.parallel import run_together
from app.services.periods import build_comparison_periods, cache_ttl_for, today_in_business_timezone
from app.services.salons_monthly import add_months
from app.services.status import data_status

# Website Book now events as Looker's CR% counts them: the step-1 website buttons plus the
# salon-selection button (Oct 2026 check: 2,404 ÷ 29,022 = 8.3% = Looker).
WEBSITE_EVENTS = (*STEPS[0][3], *STEPS[1][3])
EVENTS = (CLICK, BOOKED, *WEBSITE_EVENTS)
FIRST_MONTH = date(2026, 7, 1)
MONTHS_BACK = 12


def get_booking_trends(filters: EcommerceFilters) -> EcommerceBookingTrendsResponse:
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    end = periods.current_end
    first = max(FIRST_MONTH, add_months(end.replace(day=1), -(MONTHS_BACK - 1)))
    result = cached(
        ("ecommerce_booking_trends", first, periods.current_start, end),
        cache_ttl_for(end),
        lambda: _fetch(first, periods.current_start, end),
    )
    monthly_rows, channel_rows = result.value
    in_progress = None if latest_complete_month(end) == end.replace(day=1) else end.replace(day=1)
    return EcommerceBookingTrendsResponse(
        months=build_months(monthly_rows, in_progress) if end >= FIRST_MONTH else [],
        channels=build_channels(channel_rows),
        notes=[],
        status=data_status(result),
    )


def _fetch(first: date, start: date, end: date) -> tuple[list[dict], list[dict]]:
    # Both GA4 reports are independent: run them at the same time.
    get_monthly = partial(
        ga4.run_report,
        {
            "dateRanges": [{"startDate": first.isoformat(), "endDate": end.isoformat()}],
            "dimensions": [{"name": "yearMonth"}, {"name": "eventName"}],
            "metrics": [{"name": "eventCount"}],
            "dimensionFilter": event_filter(*EVENTS),
        },
        label="ecommerce_booking_months",
    )
    get_channels = partial(
        ga4.run_report,
        {
            "dateRanges": [{"startDate": start.isoformat(), "endDate": end.isoformat()}],
            "dimensions": [{"name": EB_CHANNEL}, {"name": "eventName"}],
            "metrics": [{"name": "eventCount"}],
            "dimensionFilter": event_filter(*EVENTS),
        },
        label="ecommerce_booking_channels",
    )
    monthly, channels = run_together(get_monthly, get_channels)
    return monthly, channels


def _kind(event: str) -> str:
    if event == CLICK:
        return "widget_clicks"
    if event == BOOKED:
        return "bookings"
    return "website_clicks"


def build_months(rows: list[dict[str, str]], in_progress: date | None) -> list[BookingMonth]:
    counts: dict[date, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    for row in rows:
        ym = row["yearMonth"]
        counts[date(int(ym[:4]), int(ym[4:6]), 1)][_kind(row["eventName"])] += as_int(
            row["eventCount"]
        )
    months = []
    for month in sorted(counts):
        c = counts[month]
        all_clicks = c["widget_clicks"] + c["website_clicks"]
        months.append(
            BookingMonth(
                month=month,
                to_date=month == in_progress,
                widget_clicks=c["widget_clicks"],
                website_clicks=c["website_clicks"],
                bookings=c["bookings"],
                booking_rate=metrics.safe_divide(c["bookings"], c["widget_clicks"]),
                booking_rate_all=metrics.safe_divide(c["bookings"], all_clicks),
            )
        )
    return months


def build_channels(rows: list[dict[str, str]]) -> list[BookingChannel]:
    """Clicks and bookings per channel (EB Channel Grouping), most clicks first."""
    counts: dict[str, dict[str, int]] = defaultdict(lambda: {"clicks": 0, "bookings": 0})
    for row in rows:
        key = "bookings" if row["eventName"] == BOOKED else "clicks"
        counts[row.get(EB_CHANNEL) or "(not set)"][key] += as_int(row["eventCount"])
    total_clicks = sum(c["clicks"] for c in counts.values())
    total_bookings = sum(c["bookings"] for c in counts.values())
    channels = [
        BookingChannel(
            channel=name,
            clicks=c["clicks"],
            bookings=c["bookings"],
            click_share=metrics.safe_divide(c["clicks"], total_clicks),
            booking_share=metrics.safe_divide(c["bookings"], total_bookings),
        )
        for name, c in counts.items()
        if c["clicks"] or c["bookings"]
    ]
    return sorted(channels, key=lambda ch: ch.clicks, reverse=True)
