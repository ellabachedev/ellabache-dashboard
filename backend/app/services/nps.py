"""NPS over time page: score per month and for the whole period, vs the same dates last year.

Source: raw.stamped_nps_comment (one row per survey answer from Stamped; tiny table). Built from the
answers, not raw.stamped_nps (monthly summaries with duplicate / odd date ranges). Matches Looker's
NPS Over Time page month by month. Rules: queries/nps/monthly.sql and docs/metrics.md.
"""

import math
from datetime import date
from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.nps import NpsMonth, NpsOverviewResponse, NpsSummary
from app.services import metrics
from app.services.filters import NpsFilters
from app.services.periods import (
    ComparisonPeriods,
    build_comparison_periods,
    cache_ttl_for,
    today_in_business_timezone,
)
from app.services.sales_kpis import period_info
from app.services.salons_monthly import add_months, is_partial
from app.services.status import data_status

NPS_TABLE = "raw.stamped_nps_comment"
SMALL_SAMPLE = 20  # below this many answers, one answer moves the score by 5+ points
SMALL_NOTE = (
    "Few people answer each month (often under 20), so one unhappy customer can move "
    "a month's score by 5 to 10 points. Look at the trend, not one month."
)


def nps_score(promoters: int, detractors: int, responses: int) -> int | None:
    """NPS = (promoters − detractors) ÷ answers × 100, rounded half away from zero (as Looker)."""
    if not responses:
        return None
    value = (promoters - detractors) / responses * 100
    return int(math.copysign(math.floor(abs(value) + 0.5), value))


def get_nps_overview(filters: NpsFilters) -> NpsOverviewResponse:
    # Answers arrive within hours, so the period runs to today; a month in progress is
    # compared with the same days last year.
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, today_in_business_timezone()
    )
    result = cached(
        ("nps_monthly", filters, periods),
        cache_ttl_for(periods.current_end),
        lambda: _query(periods),
    )
    rows = {(r["period"], r["month"]): r for r in result.value}

    months = []
    month = periods.current_start.replace(day=1)
    while month <= periods.current_end.replace(day=1):
        now = rows.get(("current", month), {})
        before = rows.get(("previous", add_months(month, -12)), {})
        months.append(_month(month, is_partial(month, periods), now, before))
        month = add_months(month, 1)

    current = [r for (p, _), r in rows.items() if p == "current"]
    previous = [r for (p, _), r in rows.items() if p == "previous"]
    small = any(0 < m.responses < SMALL_SAMPLE for m in months)
    return NpsOverviewResponse(
        period=period_info(periods),
        summary=_summary(_totals(current), _totals(previous)),
        months=months,
        notes=[SMALL_NOTE] if small else [],
        status=data_status(result),
    )


def _totals(rows: list[dict[str, Any]]) -> dict[str, int]:
    keys = ("responses", "promoters", "passives", "detractors")
    return {k: sum(r.get(k) or 0 for r in rows) for k in keys}


def _share(part: int, whole: int) -> float | None:
    return part / whole if whole else None


def _summary(now: dict[str, int], before: dict[str, int]) -> NpsSummary:
    def score(t: dict[str, int]) -> int | None:
        return nps_score(t["promoters"], t["detractors"], t["responses"])

    def share(t: dict[str, int], key: str) -> float | None:
        return _share(t[key], t["responses"])

    return NpsSummary(
        nps=metrics.points_change(score(now), score(before)),
        responses=metrics.kpi(now["responses"] or None, before["responses"] or None),
        promoter_share=metrics.points_change(share(now, "promoters"), share(before, "promoters")),
        passive_share=metrics.points_change(share(now, "passives"), share(before, "passives")),
        detractor_share=metrics.points_change(
            share(now, "detractors"), share(before, "detractors")
        ),
    )


def _month(month: date, to_date: bool, now: dict[str, Any], before: dict[str, Any]) -> NpsMonth:
    def count(row: dict[str, Any], key: str) -> int:
        return row.get(key) or 0

    return NpsMonth(
        month=month,
        to_date=to_date,
        responses=count(now, "responses"),
        promoters=count(now, "promoters"),
        passives=count(now, "passives"),
        detractors=count(now, "detractors"),
        nps=nps_score(count(now, "promoters"), count(now, "detractors"), count(now, "responses")),
        nps_last_year=nps_score(
            count(before, "promoters"), count(before, "detractors"), count(before, "responses")
        ),
        responses_last_year=count(before, "responses"),
    )


def _query(periods: ComparisonPeriods) -> list[dict[str, Any]]:
    sql = bq.load_sql("nps/monthly.sql").format(table=bq.table(NPS_TABLE))
    params = [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    return bq.run_query(sql, params, label="nps_monthly")
