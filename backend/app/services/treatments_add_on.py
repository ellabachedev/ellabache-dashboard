"""Treatments page "Product add-on rate": treatment visits that also included a retail product.

Definition (docs/metrics.md): visits with a retail product ÷ treatment visits. Aggregates only.
"""

from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.treatments import AddOnCategory, AddOnRateResponse
from app.services import metrics
from app.services.filters import (
    CATEGORY_EXPRESSION,
    NO_CATEGORY,
    SalesFilters,
    build_filter_sql,
)
from app.services.freshness import SALES_TABLE, get_complete_through
from app.services.periods import ComparisonPeriods, build_comparison_periods, cache_ttl_for
from app.services.sales_kpis import period_info
from app.services.status import data_status

# Categories with fewer visits are left out: a rate from a handful of visits (e.g. 1 of 1 = 100%)
# would look important but mean nothing.
MIN_CATEGORY_VISITS = 100
MAX_CATEGORIES = 10


def get_add_on_rate(filters: SalesFilters) -> AddOnRateResponse:
    # Same dates as the KPI cards: stopped at the last day every source has complete data.
    complete_through = get_complete_through(filters.data_source)
    periods = build_comparison_periods(filters.start_date, filters.end_date, complete_through)

    result = cached(
        ("treatments_add_on", filters, periods),
        cache_ttl_for(periods.current_end),
        lambda: _query(filters, periods),
    )
    overall = {row["period"]: row for row in result.value if row["category_label"] is None}
    now, before = overall.get("current", {}), overall.get("previous", {})

    return AddOnRateResponse(
        period=period_info(periods),
        rate=metrics.kpi(add_on_rate(now), add_on_rate(before)),
        visits=metrics.kpi(now.get("visits"), before.get("visits")),
        visits_with_product=metrics.kpi(
            now.get("visits_with_product"), before.get("visits_with_product")
        ),
        categories=_categories(result.value),
        min_visits=MIN_CATEGORY_VISITS,
        status=data_status(result),
    )


def add_on_rate(row: dict[str, Any]) -> float | None:
    """Product add-on rate = visits with a retail product ÷ treatment visits."""
    return metrics.safe_divide(row.get("visits_with_product"), row.get("visits"))


def _categories(rows: list[dict[str, Any]]) -> list[AddOnCategory]:
    """This period's 10 busiest categories, highest rate first; '(No category)' last."""
    current = [
        AddOnCategory(
            label=row["category_label"],
            visits=row["visits"],
            visits_with_product=row["visits_with_product"],
            rate=add_on_rate(row) or 0.0,
        )
        for row in rows
        if row["period"] == "current"
        and row["category_label"] is not None
        and row["visits"] >= MIN_CATEGORY_VISITS
    ]
    # The busiest categories (most visits), then sorted by rate: big low-rate categories such as
    # waxing must stay in view, they are where more product sales could come from.
    named = [c for c in current if c.label != NO_CATEGORY]
    busiest = sorted(named, key=lambda c: -c.visits)[:MAX_CATEGORIES]
    blank = [c for c in current if c.label == NO_CATEGORY]
    return sorted(busiest, key=lambda c: -c.rate) + blank


def _query(filters: SalesFilters, periods: ComparisonPeriods) -> list[dict[str, Any]]:
    filter_sql, params = build_filter_sql(filters)
    # The product check ignores the treatment category filter (product rows have other categories).
    visit_filter_sql, _ = build_filter_sql(filters.model_copy(update={"treatment_category": ()}))
    sql = bq.load_sql("treatments/add_on_rate.sql").format(
        table=bq.table(SALES_TABLE),
        filters=filter_sql,
        visit_filters=visit_filter_sql,
        category=CATEGORY_EXPRESSION,
    )
    params += [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    return bq.run_query(sql, params, label="treatments_add_on")
