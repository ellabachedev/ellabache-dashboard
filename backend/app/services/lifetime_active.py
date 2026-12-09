"""Lifetime value page, customers active in the chosen dates (Looker's view, done right).

Who: customers with an email or phone who bought in the dates (the Salon / State / Data source
filters choose who), vs the same dates last year. Their value, orders and lifespan count every
purchase up to the period end in any channel, never later ones, and each customer once (Looker
averaged lifespan per item row). Rules: queries/lifetime/active.sql and docs/metrics.md.
"""

from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.lifetime import ActiveCustomersKpis, LifetimeActiveResponse
from app.services import metrics
from app.services.filters import SalesFilters, build_filter_sql
from app.services.freshness import SALES_TABLE, get_complete_through
from app.services.periods import ComparisonPeriods, build_comparison_periods, cache_ttl_for
from app.services.sales_kpis import period_info
from app.services.status import data_status

NOTE = (
    "Covers customers who bought in these dates, so it leans to loyal regulars: "
    "their value is much higher than the average customer's (see All customers)."
)


def get_lifetime_active(filters: SalesFilters) -> LifetimeActiveResponse:
    # Only these filters choose who is active; others on the address bar are ignored.
    filters = SalesFilters(
        start_date=filters.start_date,
        end_date=filters.end_date,
        salon=filters.salon,
        state=filters.state,
        data_source=filters.data_source,
    )
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, get_complete_through(filters.data_source)
    )
    result = cached(
        ("lifetime_active", filters, periods),
        cache_ttl_for(periods.current_end),
        lambda: _query(filters, periods),
    )
    rows = {r["period"]: r for r in result.value}
    return LifetimeActiveResponse(
        period=period_info(periods),
        kpis=build_kpis(rows.get("current", {}), rows.get("previous", {})),
        notes=[NOTE],
        status=data_status(result),
    )


def build_kpis(now: dict[str, Any], before: dict[str, Any]) -> ActiveCustomersKpis:
    def both(fn) -> Any:
        return metrics.kpi(fn(now), fn(before))

    return ActiveCustomersKpis(
        customers=both(lambda r: r.get("customers")),
        avg_value=both(lambda r: r.get("avg_value")),
        median_value=both(lambda r: r.get("median_value")),
        orders_per_customer=both(lambda r: r.get("orders_per_customer")),
        # Average order value = sales in the dates ÷ orders in the dates
        avg_order_value=both(lambda r: _ratio(r.get("period_sales"), r.get("period_orders"))),
        lifespan_years=both(lambda r: r.get("lifespan_years")),
        one_order_share=both(lambda r: _ratio(r.get("one_order_customers"), r.get("customers"))),
    )


def _ratio(part: float | None, whole: float | None) -> float | None:
    if part is None or not whole:
        return None
    return part / whole


def _query(filters: SalesFilters, periods: ComparisonPeriods) -> list[dict[str, Any]]:
    filter_sql, params = build_filter_sql(filters)
    sql = bq.load_sql("lifetime/active.sql").format(table=bq.table(SALES_TABLE), filters=filter_sql)
    params += [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    return bq.run_query(sql, params, label="lifetime_active")
