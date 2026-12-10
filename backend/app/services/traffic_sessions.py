"""Traffic sources page: website visits (GA4 sessions) per month, one line per year, like Looker's
"Sessions" chart. Australia by default (owner, 10 Dec 2026), or all countries: from May 2026
overseas traffic, mostly Singapore, jumped to up to 1.2M sessions a month (bots), while Australian
visits stayed at ~90K–146K a month.

One GA4 report (GROUP BY yearMonth) per year, each cached on its own: past years no longer change.
"""

from datetime import date

from app.cache import cached
from app.clients import ga4
from app.schemas.ecommerce import SessionMonth, SessionYear, TrafficSessionsResponse
from app.services import metrics
from app.services.ecommerce_monthly import latest_complete_month
from app.services.filters import EcommerceFilters
from app.services.ga4_reports import Country, as_int, country_filter
from app.services.periods import build_comparison_periods, cache_ttl_for, today_in_business_timezone
from app.services.salons_monthly import add_months
from app.services.status import data_status

YEARS = 3  # at least this many years (the end date's year and the two before), like Looker
NOTES = {
    "australia": "Visits from Australia only; overseas visits (mostly bots) are left out.",
    "all": "All countries, including overseas visits (mostly bots since May 2026).",
}


def get_traffic_sessions(
    filters: EcommerceFilters, country: Country = "australia"
) -> TrafficSessionsResponse:
    # Same end date as the other sections (stopped at the last complete day).
    end = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    ).current_end
    first_year = min(filters.start_date.year, end.year - YEARS + 1)
    by_month: dict[date, int] = {}
    any_stale = False
    for year in range(first_year, end.year + 1):
        year_end = end if year == end.year else date(year, 12, 31)
        result = cached(
            ("traffic_sessions", year, year_end, country),
            cache_ttl_for(year_end),
            lambda y=year, e=year_end: _fetch(date(y, 1, 1), e, country),
        )
        by_month.update(result.value)
        any_stale = any_stale or result.stale
    month = latest_complete_month(end)
    return TrafficSessionsResponse(
        years=build_years(by_month, first_year, end),
        highlight=metrics.kpi(by_month.get(month), by_month.get(add_months(month, -12))),
        highlight_month=month,
        notes=[NOTES[country]],
        status=data_status(result).model_copy(update={"stale": any_stale}),
    )


def _fetch(start: date, end: date, country: Country) -> dict[date, int]:
    where = country_filter(country)
    rows = ga4.run_report(
        {
            "dateRanges": [{"startDate": start.isoformat(), "endDate": end.isoformat()}],
            "dimensions": [{"name": "yearMonth"}],
            "metrics": [{"name": "sessions"}],
            **({"dimensionFilter": where} if where else {}),
        },
        label="traffic_sessions",
    )
    return parse_rows(rows)


def parse_rows(rows: list[dict[str, str]]) -> dict[date, int]:
    """{first day of month: sessions}; GA4's yearMonth looks like "202608"."""
    return {
        date(int(r["yearMonth"][:4]), int(r["yearMonth"][4:]), 1): as_int(r["sessions"])
        for r in rows
    }


def build_years(by_month: dict[date, int], first_year: int, end: date) -> list[SessionYear]:
    # The end date's month is "to date" unless the end date is its last day.
    end_month = end.replace(day=1)
    in_progress = None if latest_complete_month(end) == end_month else end_month
    return [
        SessionYear(
            year=year,
            months=[
                SessionMonth(
                    month=m,
                    to_date=date(year, m, 1) == in_progress,
                    sessions=by_month[date(year, m, 1)],
                )
                for m in range(1, 13)
                if date(year, m, 1) in by_month
            ],
        )
        for year in range(first_year, end.year + 1)
    ]
