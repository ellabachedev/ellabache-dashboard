"""Sales page "Revenue by ..." charts (products or treatments): ranked bars, top N + Others."""

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.sales import BreakdownBar, BreakdownDimension, BreakdownResponse
from app.services import metrics
from app.services.filters import (
    CATEGORY_EXPRESSION,
    SalesFilters,
    build_filter_sql,
    date_range_params,
)
from app.services.freshness import SALES_TABLE
from app.services.periods import cache_ttl_for
from app.services.sales_sections import LIST_SCOPES, SalesSection
from app.services.status import data_status

# Whitelist: chart dimension -> SQL expression. Only these can reach the SQL text.
DIMENSIONS: dict[str, str] = {
    "category": CATEGORY_EXPRESSION,
    "state": "IFNULL(state_of_transaction, '(Unknown state)')",
    # Shopify orders not linked to a salon are a real channel, not a gap (checked Oct 2026: 88% of
    # product sales with no salon were Shopify). Salon rows with no salon stay "unknown".
    "salon": (
        "IFNULL(salon_name, IF(data_source = 'Shopify', 'Shopify (no salon linked)', "
        "'(Salon not recorded)'))"
    ),
    "item": "IFNULL(item_name, '(No name)')",
}
OTHERS_LABEL = "Others"
MAX_TOP_N = 50


def get_breakdown(
    filters: SalesFilters,
    dimension: BreakdownDimension,
    top_n: int = 10,
    section: SalesSection = "products",
) -> BreakdownResponse:
    top_n = max(1, min(top_n, MAX_TOP_N))
    if dimension in COMBINED:
        result = _combined(filters, section)
        rows = _top_rows([r for r in result.value if r["dimension"] == dimension], top_n)
        return _response(filters, dimension, rows, data_status(result))

    def compute() -> list[dict]:
        filter_sql, params = build_filter_sql(filters)
        sql = bq.load_sql("sales/breakdown.sql").format(
            table=bq.table(SALES_TABLE),
            filters=filter_sql,
            dimension=DIMENSIONS[dimension],
            section_scope=LIST_SCOPES[section],
        )
        params += date_range_params(filters.start_date, filters.end_date)
        params.append(bq.scalar("top_n", "INT64", top_n))
        return bq.run_query(sql, params, label=f"{section}_breakdown_{dimension}")

    result = cached(
        (f"{section}_breakdown", filters, dimension, top_n),
        cache_ttl_for(filters.end_date),
        compute,
    )
    return _response(filters, dimension, result.value, data_status(result))


# Category, state and salon come from one query (one table scan, see breakdown_all.sql), cached
# once per filter set; each chart takes its own rows from it.
COMBINED = ("category", "state", "salon")


def _combined(filters: SalesFilters, section: SalesSection):
    def compute() -> list[dict]:
        filter_sql, params = build_filter_sql(filters)
        sql = bq.load_sql("sales/breakdown_all.sql").format(
            table=bq.table(SALES_TABLE),
            filters=filter_sql,
            category=DIMENSIONS["category"],
            state=DIMENSIONS["state"],
            salon=DIMENSIONS["salon"],
            section_scope=LIST_SCOPES[section],
        )
        params += date_range_params(filters.start_date, filters.end_date)
        params.append(bq.scalar("max_top_n", "INT64", MAX_TOP_N))
        return bq.run_query(sql, params, label=f"{section}_breakdown_all")

    return cached((f"{section}_breakdown_all", filters), cache_ttl_for(filters.end_date), compute)


def _top_rows(rows: list[dict], top_n: int) -> list[dict]:
    """The top_n named groups (rows come largest first) plus every unknown group."""
    named = [r for r in rows if not r["is_unknown"]][:top_n]
    return named + [r for r in rows if r["is_unknown"]]


def _response(filters: SalesFilters, dimension: str, rows: list[dict], status) -> BreakdownResponse:
    total = float(rows[0]["grand_total"] or 0.0) if rows else 0.0

    # Named groups first (largest first), then "Others", then unknown groups such as
    # "(No category)" last: a data gap should never top the chart.
    named = [_row_bar(r, total) for r in rows if not r["is_unknown"]]
    unknown = [_row_bar(r, total) for r in rows if r["is_unknown"]]
    bars = list(named)
    if rows and rows[0]["group_count"] > len(named):
        others = total - sum(bar.revenue for bar in named + unknown)
        bars.append(_bar(OTHERS_LABEL, others, total))
    bars += unknown

    return BreakdownResponse(
        dimension=dimension,
        start_date=filters.start_date,
        end_date=filters.end_date,
        bars=bars,
        total_revenue=total,
        status=status,
    )


def _bar(label: str, revenue: float, total: float) -> BreakdownBar:
    return BreakdownBar(label=label, revenue=revenue, share=metrics.safe_divide(revenue, total))


def _row_bar(row: dict, total: float) -> BreakdownBar:
    return _bar(row["label"], float(row["revenue"] or 0.0), total)
