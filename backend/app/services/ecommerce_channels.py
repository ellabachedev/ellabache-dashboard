"""Ecommerce channels page: website visits, orders and bookings per channel (GA4 Data API).

Channels = GA4's "EB Channel Grouping", the list Looker uses (Organic Search, Paid Social …).
GA4 misses some orders and bookings (cookie consent, Safari, the booking widget's iframe), so use
these to compare channels, not as totals; Shopify has the official order count (docs/metrics.md).
"""

from functools import partial
from typing import Any

from app.cache import cached
from app.clients import ga4
from app.schemas.ecommerce import ChannelRow, EcommerceChannelsResponse
from app.services import metrics
from app.services.filters import EcommerceFilters
from app.services.ga4_reports import (
    EB_CHANNEL,
    Country,
    as_float,
    as_int,
    country_filter,
    date_ranges,
    event_filter,
)
from app.services.parallel import run_together
from app.services.periods import (
    ComparisonPeriods,
    build_comparison_periods,
    cache_ttl_for,
    today_in_business_timezone,
)
from app.services.sales_kpis import period_info
from app.services.status import data_status

BOOKING_EVENT = "shortcuts_booking_success"


def get_channels(filters: EcommerceFilters, country: Country = "all") -> EcommerceChannelsResponse:
    """Visits, orders, revenue and bookings per channel. country: "australia" or "all" (Traffic
    sources asks for Australia by default; the Ads page uses all countries, as before)."""
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    result = cached(
        ("ecommerce_channels", periods, country),
        cache_ttl_for(periods.current_end),
        lambda: _fetch(periods, country),
    )
    traffic, bookings = result.value
    rows = build_rows(traffic, bookings)
    return EcommerceChannelsResponse(
        period=period_info(periods),
        rows=rows,
        total_sessions=sum(r.sessions for r in rows),
        total_bookings=sum(r.bookings for r in rows),
        total_conversion_rate=metrics.safe_divide(
            sum(r.orders for r in rows), sum(r.sessions for r in rows)
        ),
        notes=[],
        status=data_status(result),
    )


def build_rows(traffic: list[dict[str, str]], bookings: list[dict[str, str]]) -> list[ChannelRow]:
    """One row per channel; channels with no visits this year and last are left out."""
    stats: dict[str, dict[str, Any]] = {}

    def row(channel: str) -> dict[str, Any]:
        empty = {
            "sessions": 0,
            "sessions_last_year": 0,
            "orders": 0,
            "orders_last_year": 0,
            "revenue": 0.0,
            "revenue_last_year": 0.0,
            "bookings": 0,
        }
        return stats.setdefault(channel or "(not set)", empty)

    for r in traffic:
        entry = row(r[EB_CHANNEL])
        if r["dateRange"] == "current":
            entry["sessions"] += as_int(r["sessions"])
            entry["orders"] += as_int(r["transactions"])
            entry["revenue"] += as_float(r["purchaseRevenue"])
        else:
            entry["sessions_last_year"] += as_int(r["sessions"])
            entry["orders_last_year"] += as_int(r["transactions"])
            entry["revenue_last_year"] += as_float(r["purchaseRevenue"])
    for r in bookings:
        if r["dateRange"] == "current":
            row(r[EB_CHANNEL])["bookings"] += as_int(r["eventCount"])

    total = sum(s["sessions"] for s in stats.values())
    total_revenue = sum(s["revenue"] for s in stats.values())
    rows = [
        ChannelRow(
            channel=channel,
            sessions=s["sessions"],
            sessions_last_year=s["sessions_last_year"],
            sessions_change=metrics.change_ratio(s["sessions"], s["sessions_last_year"]),
            share=metrics.safe_divide(s["sessions"], total),
            orders=s["orders"],
            revenue=round(s["revenue"], 2),
            bookings=s["bookings"],
            orders_last_year=s["orders_last_year"],
            revenue_last_year=round(s["revenue_last_year"], 2),
            conversion_rate=metrics.safe_divide(s["orders"], s["sessions"]),
            revenue_per_session=metrics.safe_divide(s["revenue"], s["sessions"]),
            revenue_share=metrics.safe_divide(s["revenue"], total_revenue),
        )
        for channel, s in stats.items()
        if s["sessions"] or s["sessions_last_year"] or s["bookings"]
    ]
    return sorted(rows, key=lambda r: (-r.sessions, -r.bookings, r.channel))


def _fetch(
    periods: ComparisonPeriods, country: Country
) -> tuple[list[dict[str, str]], list[dict[str, str]]]:
    ranges = date_ranges(periods)
    where = country_filter(country)
    # Both GA4 reports are independent: run them at the same time.
    get_traffic = partial(
        ga4.run_report,
        {
            "dateRanges": ranges,
            "dimensions": [{"name": EB_CHANNEL}],
            "metrics": [
                {"name": "sessions"},
                {"name": "transactions"},
                {"name": "purchaseRevenue"},
            ],
            **({"dimensionFilter": where} if where else {}),
        },
        label="ecommerce_channels_traffic",
    )
    get_bookings = partial(
        ga4.run_report,
        {
            "dateRanges": ranges,
            "dimensions": [{"name": EB_CHANNEL}],
            "metrics": [{"name": "eventCount"}],
            "dimensionFilter": event_filter(BOOKING_EVENT, country=country),
        },
        label="ecommerce_channels_bookings",
    )
    traffic, bookings = run_together(get_traffic, get_bookings)
    return traffic, bookings
