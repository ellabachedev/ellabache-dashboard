"""Gift products page: the calculations, from gift lines and daily order totals (no BigQuery here).

Definitions (docs/metrics.md):
- gift order = a Shopify order with at least one $0 gift line; each order counted once;
- gift sales = the order values of gift orders; AOV = sales ÷ orders;
- offers come from BOGOS (gifts_offers.py), not from here.
"""

import re
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date, timedelta
from typing import Any

from app.schemas.gifts import GiftDay, GiftProduct
from app.services import metrics

_IDS = re.compile(r"\d+")  # "236068-236069-243684" -> the three offer ids


@dataclass
class Order:
    day: date
    value: float
    units: dict[str, int] = field(default_factory=dict)  # sku -> units given
    offer_ids: frozenset[int] = frozenset()  # BOGOS offers that applied ("__bogos_tracking")


def orders_from_lines(lines: list[dict[str, Any]]) -> dict[str, Order]:
    """Gift lines -> one Order per order id (order value counted once)."""
    orders: dict[str, Order] = {}
    for line in lines:
        order = orders.setdefault(
            line["order_id"],
            Order(
                line["day"],
                line["order_value"] or 0.0,
                offer_ids=frozenset(map(int, _IDS.findall(line.get("bogos_offer_ids") or ""))),
            ),
        )
        order.units[line["sku"]] = order.units.get(line["sku"], 0) + (line["quantity"] or 0)
    return orders


@dataclass(frozen=True)
class SkuInfo:
    title: str
    gift_type: str
    image_url: str | None


def sku_info(lines: list[dict[str, Any]]) -> dict[str, SkuInfo]:
    """sku -> title, gift type and image, from the lines."""
    return {
        line["sku"]: SkuInfo(line["title"], line["gift_type"], line.get("image_url"))
        for line in lines
    }


def units_by_type(lines: list[dict[str, Any]]) -> dict[str, int]:
    totals: dict[str, int] = defaultdict(int)
    for line in lines:
        totals[line["gift_type"]] += line["quantity"] or 0
    return totals


def aov(sales: float, orders: int) -> float | None:
    return metrics.safe_divide(sales, orders)


def uplift(gift_aov: float | None, other_aov: float | None) -> float | None:
    """How much higher the gift orders' AOV is: 0.4 = 40% higher."""
    return metrics.change_ratio(gift_aov, other_aov)


def products(orders: dict[str, Order], info: dict[str, SkuInfo]) -> list[GiftProduct]:
    """One row per gift SKU: units, the orders that got it, and those orders' value."""
    stats: dict[str, dict[str, float]] = defaultdict(
        lambda: {"units": 0, "orders": 0, "sales": 0.0}
    )
    for order in orders.values():
        for sku, units in order.units.items():
            stats[sku]["units"] += units
            stats[sku]["orders"] += 1
            stats[sku]["sales"] += order.value
    rows = [
        GiftProduct(
            sku=sku,
            title=info[sku].title,
            gift_type=info[sku].gift_type,
            image_url=info[sku].image_url,
            units=int(s["units"]),
            orders=int(s["orders"]),
            sales=s["sales"],
            aov=aov(s["sales"], int(s["orders"])),
        )
        for sku, s in stats.items()
    ]
    return sorted(rows, key=lambda row: (-row.units, row.sku))


def daily(
    orders: dict[str, Order], no_gift_by_day: dict[date, tuple[int, float]], start: date, end: date
) -> list[GiftDay]:
    """Every day of the period: orders with the chosen gifts vs orders with no gift at all.
    no_gift_by_day: day -> (orders, sales) of orders without any gift."""
    gift: dict[date, list[float]] = defaultdict(list)
    for order in orders.values():
        gift[order.day].append(order.value)
    rows = []
    day = start
    while day <= end:
        g_orders, g_sales = len(gift[day]), sum(gift[day])
        o_orders, o_sales = no_gift_by_day.get(day, (0, 0.0))
        rows.append(
            GiftDay(
                day=day,
                gift_orders=g_orders,
                other_orders=max(o_orders, 0),
                gift_aov=aov(g_sales, g_orders),
                other_aov=aov(o_sales, o_orders) if o_orders > 0 else None,
            )
        )
        day += timedelta(days=1)
    return rows
