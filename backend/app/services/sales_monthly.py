"""Sales page "Sales per month" chart (products or treatments): the last 13 months up to the
page's end date, each against the same month last year.

Whatever the start date, the chart shows 13 months (a 30-day period gave a 2-point "trend");
the score cards keep the chosen dates. A month in progress is compared with the same days last
year, never the full month (CLAUDE.md hard rule 7).
"""

from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.sales import SalesMonth, SalesMonthlyResponse
from app.services import metrics
from app.services.filters import SalesFilters, build_filter_sql
from app.services.freshness import SALES_TABLE, get_complete_through
from app.services.periods import ComparisonPeriods, cache_ttl_for
from app.services.sales_sections import SECTION_SCOPES, SalesSection
from app.services.salons_monthly import add_months, chart_periods, is_partial
from app.services.status import data_status


def get_sales_monthly(filters: SalesFilters, section: SalesSection) -> SalesMonthlyResponse:
    periods = chart_periods(filters.end_date, get_complete_through(filters.data_source))
    # Key on the window, not the start date: every start date gives the same chart.
    key_filters = filters.model_copy(update={"start_date": periods.current_start})
    result = cached(
        (f"{section}_monthly", key_filters, periods),
        cache_ttl_for(periods.current_end),
        lambda: _query(filters, section, periods),
    )
    revenue = {(r["period"], r["month"]): r["revenue"] for r in result.value}

    start_month = periods.current_start.replace(day=1)
    end_month = periods.current_end.replace(day=1)
    months = []
    month = start_month
    while month <= end_month:
        months.append(
            SalesMonth(
                month=month,
                to_date=is_partial(month, periods),
                revenue=metrics.kpi(
                    revenue.get(("current", month)),
                    revenue.get(("previous", add_months(month, -12))),
                ),
            )
        )
        month = add_months(month, 1)

    return SalesMonthlyResponse(
        start_month=start_month, end_month=end_month, months=months, status=data_status(result)
    )


def _query(
    filters: SalesFilters, section: SalesSection, periods: ComparisonPeriods
) -> list[dict[str, Any]]:
    filter_sql, params = build_filter_sql(filters)
    sql = bq.load_sql("sales/monthly.sql").format(
        table=bq.table(SALES_TABLE), filters=filter_sql, section_scope=SECTION_SCOPES[section]
    )
    params += [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    return bq.run_query(sql, params, label=f"{section}_monthly")
