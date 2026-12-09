"""Small helpers to build GA4 report requests for a page's two periods (this year, last year)."""

from typing import Any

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


def event_filter(*event_names: str) -> dict[str, Any]:
    """Keep only rows for these GA4 events."""
    return {"filter": {"fieldName": "eventName", "inListFilter": {"values": list(event_names)}}}


def as_int(value: str | None) -> int:
    return int(float(value)) if value else 0


def as_float(value: str | None) -> float:
    return float(value) if value else 0.0
