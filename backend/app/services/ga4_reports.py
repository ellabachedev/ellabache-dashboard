"""Small helpers to build GA4 report requests for a page's two periods (this year, last year)."""

from typing import Any, Literal

from app.services.periods import ComparisonPeriods

# GA4 custom channel group "Session EB Channel Grouping": the channel list Looker's report uses.
EB_CHANNEL = "sessionCustomChannelGroup:5827662466"


def date_ranges(periods: ComparisonPeriods) -> list[dict[str, str]]:
    """Both periods, named so each GA4 row says which one it belongs to (column "dateRange")."""
    return [
        {
            "startDate": periods.current_start.isoformat(),
            "endDate": periods.current_end.isoformat(),
            "name": "current",
        },
        {
            "startDate": periods.previous_start.isoformat(),
            "endDate": periods.previous_end.isoformat(),
            "name": "previous",
        },
    ]


# Booking events count only visitors in Australia (owner, 10 Dec 2026): overseas clicks and
# bookings (~1.5–1.7% in Jul–Nov 2026, incl. Nepal, probably the team) are not real customers.
# Traffic sources lets people choose: Australia (default) or all countries.
AUSTRALIA_ONLY = {
    "filter": {"fieldName": "country", "stringFilter": {"value": "Australia", "matchType": "EXACT"}}
}
Country = Literal["australia", "all"]


def country_filter(country: Country) -> dict[str, Any] | None:
    """GA4 filter for the chosen country: Australia only, or none for all countries."""
    return AUSTRALIA_ONLY if country == "australia" else None


def event_filter(*event_names: str, country: Country = "australia") -> dict[str, Any]:
    """Keep only rows for these GA4 events, from visitors in Australia unless country="all"."""
    events = {"filter": {"fieldName": "eventName", "inListFilter": {"values": list(event_names)}}}
    where = country_filter(country)
    return {"andGroup": {"expressions": [events, where]}} if where else events


def as_int(value: str | None) -> int:
    return int(float(value)) if value else 0


def as_float(value: str | None) -> float:
    return float(value) if value else 0.0
