"""Gift products page: runs the two queries (cached) and builds the response.

Source: Shopify orders and line items synced into BigQuery (raw.shopify_*), plus the manual gift
list raw.gift_products for the gift type. No BOGOS or Shopify API (owner's choice, 8 Dec 2026).

Gift type filter (owner's choice, 8 Dec 2026): the gift figures, offers and products use only the
chosen types; "without a gift" always means orders with NO gift of any type, so a Bonus Mini order
never counts as "without a gift" when GWP is chosen.
"""

from datetime import date
from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.gifts import GiftKpis, GiftsResponse
from app.services import gifts_calc as calc
from app.services import metrics
from app.services.filters import SalesFilters
from app.services.freshness import get_complete_through
from app.services.periods import ComparisonPeriods, build_comparison_periods, cache_ttl_for
from app.services.sales_kpis import period_info
from app.services.status import data_status

TABLES = {
    "orders": "raw.shopify_orders",
    "line_items": "raw.shopify_order_lineitems",
    "gift_products": "raw.gift_products",
}
DayTotals = dict[date, tuple[int, float]]  # day -> (orders, sales)


def get_gifts(filters: SalesFilters, gift_types: tuple[str, ...] = ()) -> GiftsResponse:
    """gift_types: the chosen gift types (empty = all)."""
    # Same dates last year, stopped at the last day Shopify data is complete
    periods = build_comparison_periods(
        filters.start_date, filters.end_date, get_complete_through(("Shopify",))
    )
    ttl = cache_ttl_for(periods.current_end)
    # The queries never depend on the gift type, so one cached answer serves every choice
    lines = cached(("gift_lines", periods), ttl, lambda: _run("gift_lines", periods))
    days = cached(("gift_daily_orders", periods), ttl, lambda: _run("daily_orders", periods))

    def chosen(row: dict[str, Any]) -> bool:
        return not gift_types or row["gift_type"] in gift_types

    now_all = [r for r in lines.value if r["period"] == "current"]
    before_all = [r for r in lines.value if r["period"] == "previous"]
    now_lines, before_lines = (
        [r for r in now_all if chosen(r)],
        [r for r in before_all if chosen(r)],
    )

    no_gift_now = _no_gift(_by_day(days.value, "current"), calc.orders_from_lines(now_all))
    no_gift_before = _no_gift(_by_day(days.value, "previous"), calc.orders_from_lines(before_all))
    all_now, all_before = _by_day(days.value, "current"), _by_day(days.value, "previous")
    now_orders, before_orders = (
        calc.orders_from_lines(now_lines),
        calc.orders_from_lines(before_lines),
    )
    info = calc.sku_info(now_lines)

    return GiftsResponse(
        period=period_info(periods),
        kpis=GiftKpis(
            **{
                name: metrics.kpi(now, before)
                for (name, now), before in zip(
                    _figures(now_orders, now_lines, all_now, no_gift_now).items(),
                    _figures(before_orders, before_lines, all_before, no_gift_before).values(),
                    strict=True,
                )
            }
        ),
        offers=calc.offers(now_orders, info, no_gift_now),
        products=calc.products(now_orders, info),
        daily=calc.daily(now_orders, no_gift_now, periods.current_start, periods.current_end),
        notes=[],
        status=data_status(lines),
    )


def _by_day(rows: list[dict[str, Any]], period: str) -> DayTotals:
    return {r["day"]: (r["orders"] or 0, r["sales"] or 0.0) for r in rows if r["period"] == period}


def _no_gift(all_days: DayTotals, any_gift_orders: dict[str, calc.Order]) -> DayTotals:
    """Per day: all Shopify orders minus the orders that got a gift of any type."""
    gift: dict[date, tuple[int, float]] = {}
    for order in any_gift_orders.values():
        count, value = gift.get(order.day, (0, 0.0))
        gift[order.day] = (count + 1, value + order.value)
    return {
        day: (count - gift.get(day, (0, 0.0))[0], value - gift.get(day, (0, 0.0))[1])
        for day, (count, value) in all_days.items()
    }


def _figures(orders: dict, lines: list, all_days: DayTotals, no_gift: DayTotals) -> dict[str, Any]:
    """The score-card values for one period (the chosen gift types)."""
    g_orders = len(orders)
    g_sales = sum(o.value for o in orders.values())
    units = calc.units_by_type(lines)
    gift_aov = calc.aov(g_sales, g_orders)
    other_aov = calc.aov(
        sum(value for _, value in no_gift.values()), sum(count for count, _ in no_gift.values())
    )
    return {
        "gift_orders": g_orders,
        "gift_share": metrics.safe_divide(g_orders, sum(count for count, _ in all_days.values())),
        "gift_sales": g_sales,
        "gift_aov": gift_aov,
        "other_aov": other_aov,
        "aov_uplift": calc.uplift(gift_aov, other_aov),
        "units_bonus_mini": units.get("Bonus Mini", 0),
        "units_gwp": units.get("GWP", 0),
        "units_unclassified": units.get("Unclassified", 0),
    }


def _run(name: str, periods: ComparisonPeriods) -> list[dict[str, Any]]:
    sql = bq.load_sql(f"gifts/{name}.sql").format(
        **{key: bq.table(table) for key, table in TABLES.items()}
    )
    params = [
        bq.scalar("current_start", "DATE", periods.current_start),
        bq.scalar("current_end", "DATE", periods.current_end),
        bq.scalar("previous_start", "DATE", periods.previous_start),
        bq.scalar("previous_end", "DATE", periods.previous_end),
    ]
    return bq.run_query(sql, params, label=f"gifts_{name}")
