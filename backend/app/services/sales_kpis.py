"""Sales page KPI cards ("National > Total" + the page's own section) with year-on-year change."""

from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.common import ComparisonPeriodInfo
from app.schemas.products import ProductsKpisResponse
from app.schemas.sales import SalesKpis
from app.schemas.treatments import TreatmentsKpisResponse
from app.services import metrics
from app.services.filters import SalesFilters, build_filter_sql
from app.services.freshness import SALES_TABLE, get_complete_through
from app.services.periods import ComparisonPeriods, build_comparison_periods, cache_ttl_for
from app.services.sales_sections import SECTION_SCOPES, SalesSection
from app.services.status import data_status


def get_products_kpis(
    filters: SalesFilters, align_to_complete_data: bool = True
) -> ProductsKpisResponse:
    return ProductsKpisResponse(**_get_kpis(filters, "products", align_to_complete_data))


def get_treatments_kpis(
    filters: SalesFilters, align_to_complete_data: bool = True
) -> TreatmentsKpisResponse:
    return TreatmentsKpisResponse(**_get_kpis(filters, "treatments", align_to_complete_data))


def _get_kpis(filters: SalesFilters, section: SalesSection, align: bool) -> dict[str, Any]:
    complete_through = get_complete_through(filters.data_source) if align else None
    periods = build_comparison_periods(filters.start_date, filters.end_date, complete_through)

    result = cached(
        (f"{section}_kpis", filters, periods),
        cache_ttl_for(periods.current_end),
        lambda: _query_kpis(filters, section, periods),
    )
    rows_by_period = {row["period"]: row for row in result.value}
    current = rows_by_period.get("current", {})
    previous = rows_by_period.get("previous", {})

    total = _section(current, previous, "total")
    own = _section(current, previous, section)
    return {
        "period": period_info(periods),
        "total": total,
        section: own,
        # Section sales ÷ Total sales (shown on the Treatments page, which has no Total section).
        "share_of_total": metrics.kpi(
            metrics.safe_divide(own.revenue.value, total.revenue.value),
            metrics.safe_divide(own.revenue.previous, total.revenue.previous),
        ),
        "notes": _notes(periods),
        "status": data_status(result),
    }


def _query_kpis(
    filters: SalesFilters, section: SalesSection, periods: ComparisonPeriods
) -> list[dict[str, Any]]:
    filter_sql, params = build_filter_sql(filters)
    sql = bq.load_sql("sales/kpis.sql").format(
        table=bq.table(SALES_TABLE),
        filters=filter_sql,
        section=section,
        section_scope=SECTION_SCOPES[section],
    )
    params += [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    return bq.run_query(sql, params, label=f"{section}_kpis")


def _section(current: dict, previous: dict, prefix: str) -> SalesKpis:
    """Build one KPI section from the `<prefix>_*` columns of the current and previous rows."""

    def values(row: dict) -> dict[str, float | None]:
        revenue = row.get(f"{prefix}_revenue")
        transactions = row.get(f"{prefix}_transactions")
        customers = row.get(f"{prefix}_customers")
        returning = row.get(f"{prefix}_returning_customers")
        return {
            "revenue": revenue,
            "transactions": transactions,
            "aov": metrics.safe_divide(revenue, transactions),
            "customers": customers,
            "new_customers": metrics.new_customers(customers, returning),
            "returning_customers": returning,
            "new_customer_revenue": row.get(f"{prefix}_new_customer_revenue"),
            "returning_customer_revenue": row.get(f"{prefix}_returning_customer_revenue"),
        }

    now, before = values(current), values(previous)
    return SalesKpis(**{name: metrics.kpi(now[name], before[name]) for name in now})


def period_info(periods: ComparisonPeriods) -> ComparisonPeriodInfo:
    return ComparisonPeriodInfo(
        start_date=periods.current_start,
        end_date=periods.current_end,
        previous_start_date=periods.previous_start,
        previous_end_date=periods.previous_end,
        requested_end_date=periods.requested_end,
        trimmed_to_complete_data=periods.trimmed,
    )


def _notes(periods: ComparisonPeriods) -> list[str]:
    # Owner's choice (2 Dec 2026): no note when the period is trimmed to complete data; the period
    # chip already shows the exact dates compared (period.trimmed_to_complete_data is still sent).
    return []
