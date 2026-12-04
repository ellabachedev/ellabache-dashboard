"""Salons vs Shopify (online) for one scope of rows, with the same dates last year.

Used by the Products page panels "Product sales by channel" and "Gift cards sold".
Aggregates only, no customer details.
"""

from typing import Any, Literal

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.sales import ChannelSplitResponse, ChannelTotals
from app.services import metrics
from app.services.filters import SalesFilters, build_filter_sql
from app.services.freshness import SALES_TABLE, get_complete_through
from app.services.periods import ComparisonPeriods, build_comparison_periods, cache_ttl_for
from app.services.sales_kpis import period_info
from app.services.sales_sections import SECTION_SCOPES
from app.services.status import data_status

ChannelSplitScope = Literal["products", "gift_cards"]

# Whitelist: only these SQL conditions can reach the query text (see docs/metrics.md).
CHANNEL_SPLIT_SCOPES: dict[str, str] = {
    # Same rows as the "Product sales" KPI section (gift cards sold included).
    "products": SECTION_SCOPES["products"],
    # Gift cards SOLD (is_revenue not checked: salon Enterprise cards are flagged 0). Cards used to
    # pay are 'GiftCertificate' rows, not included. Verified 4 Dec 2026.
    "gift_cards": "item_type = 'Product' AND is_gift_card = 'Is Gift Card'",
}

CHANNELS = ("salons", "online")


def get_channel_split(filters: SalesFilters, scope: ChannelSplitScope) -> ChannelSplitResponse:
    # Same dates as the KPI cards: stopped at the last day every source has complete data.
    complete_through = get_complete_through(filters.data_source)
    periods = build_comparison_periods(filters.start_date, filters.end_date, complete_through)

    result = cached(
        (f"{scope}_channel_split", filters, periods),
        cache_ttl_for(periods.current_end),
        lambda: _query(filters, scope, periods),
    )
    totals = _by_period_and_channel(result.value)
    return ChannelSplitResponse(
        period=period_info(periods),
        total=_channel(totals, CHANNELS),
        salons=_channel(totals, ("salons",)),
        online=_channel(totals, ("online",)),
        status=data_status(result),
    )


def _by_period_and_channel(rows: list[dict[str, Any]]) -> dict[tuple[str, str], dict[str, float]]:
    return {
        (row["period"], row["channel"]): {
            "revenue": row["revenue"] or 0.0,
            "orders": row["orders"] or 0,
        }
        for row in rows
    }


def _channel(totals: dict, channels: tuple[str, ...]) -> ChannelTotals:
    # Total = salons + online. A salon receipt and a Shopify order are never the same order.
    def add(period: str, field: str) -> float:
        return sum(totals.get((period, ch), {}).get(field, 0) for ch in channels)

    return ChannelTotals(
        revenue=metrics.kpi(add("current", "revenue"), add("previous", "revenue")),
        orders=metrics.kpi(add("current", "orders"), add("previous", "orders")),
    )


def _query(
    filters: SalesFilters, scope: ChannelSplitScope, periods: ComparisonPeriods
) -> list[dict[str, Any]]:
    filter_sql, params = build_filter_sql(filters)
    sql = bq.load_sql("sales/channel_split.sql").format(
        table=bq.table(SALES_TABLE), filters=filter_sql, scope=CHANNEL_SPLIT_SCOPES[scope]
    )
    params += [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    return bq.run_query(sql, params, label=f"{scope}_channel_split")
