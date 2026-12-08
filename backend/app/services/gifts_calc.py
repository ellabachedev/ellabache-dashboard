"""Gift products page: the calculations, from gift lines and daily order totals (no BigQuery here).

Definitions (docs/metrics.md):
- gift order = a Shopify order with at least one $0 gift line; each order counted once;
- gift sales = the order values of gift orders; AOV = sales ÷ orders;
- offers are worked out from the data (no BOGOS API): each gift SKU's run of days, split when the
  SKU stops for more than GAP_DAYS; runs of the same gift type that start and end within
  SAME_OFFER_DAYS of each other, and are mostly given in the same orders, are one offer.
"""

from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date, timedelta
from typing import Any

from app.schemas.gifts import GiftDay, GiftOffer, GiftProduct
from app.services import metrics

GAP_DAYS = 3
SAME_OFFER_DAYS = 2
TOGETHER_SHARE = 0.5  # share of orders that got both gifts for them to count as one offer
SIMILAR_SHARE = 0.7  # and the less-given gift is given at least this share as often as the other


@dataclass
class Order:
    day: date
    value: float
    units: dict[str, int] = field(default_factory=dict)  # sku -> units given


def orders_from_lines(lines: list[dict[str, Any]]) -> dict[str, Order]:
    """Gift lines -> one Order per order id (order value counted once)."""
    orders: dict[str, Order] = {}
    for line in lines:
        order = orders.setdefault(line["order_id"], Order(line["day"], line["order_value"] or 0.0))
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


def _runs(days: list[date]) -> list[tuple[date, date]]:
    """Sorted days -> (start, end) runs, split where the gap is more than GAP_DAYS."""
    runs: list[tuple[date, date]] = []
    for day in days:
        if runs and (day - runs[-1][1]).days <= GAP_DAYS + 1:
            runs[-1] = (runs[-1][0], day)
        else:
            runs.append((day, day))
    return runs


def offers(
    orders: dict[str, Order],
    info: dict[str, SkuInfo],
    other_by_day: dict[date, tuple[int, float]],
) -> list[GiftOffer]:
    """Offers worked out from the data. other_by_day: day -> (orders, sales) without a gift."""
    days_by_sku: dict[str, set[date]] = defaultdict(set)
    for order in orders.values():
        for sku in order.units:
            days_by_sku[sku].add(order.day)

    # Group SKU runs of the same type that start and end together AND are mostly given in the
    # same orders into one offer (two GWP offers can run on the same dates: 8 Dec 2026, BOGOS had
    # "43617 + 43879" and "43778 + 43817" both from 23 Nov).
    groups: list[dict[str, Any]] = []
    for sku in sorted(days_by_sku):
        for start, end in _runs(sorted(days_by_sku[sku])):
            gift_type = info[sku].gift_type
            match = next(
                (
                    g
                    for g in groups
                    if g["type"] == gift_type
                    and abs((g["start"] - start).days) <= SAME_OFFER_DAYS
                    and abs((g["end"] - end).days) <= SAME_OFFER_DAYS
                    and _given_together(
                        orders, sku, g["skus"], min(start, g["start"]), max(end, g["end"])
                    )
                ),
                None,
            )
            if match:
                match["skus"].add(sku)
                match["start"], match["end"] = min(match["start"], start), max(match["end"], end)
            else:
                groups.append({"type": gift_type, "skus": {sku}, "start": start, "end": end})

    return sorted(
        (_offer(g, orders, info, other_by_day) for g in groups),
        key=lambda offer: (offer.start, offer.name),
        reverse=True,
    )


def _given_together(
    orders: dict[str, Order], sku: str, group_skus: set[str], start: date, end: date
) -> bool:
    """True when, in these dates, at least TOGETHER_SHARE of the orders that got `sku` (or that got
    the group, whichever is smaller) got both, and both are given about as often: one offer."""
    with_sku = with_group = both = 0
    for order in orders.values():
        if not start <= order.day <= end:
            continue
        has_sku = sku in order.units
        has_group = any(s in order.units for s in group_skus)
        with_sku += has_sku
        with_group += has_group
        both += has_sku and has_group
    smaller, larger = min(with_sku, with_group), max(with_sku, with_group)
    # Also given about as often: a tier ("spend more, get a second gift") is given to fewer
    # orders, all of which also got the first gift, and is its own offer.
    return smaller > 0 and both / smaller >= TOGETHER_SHARE and smaller / larger >= SIMILAR_SHARE


def _offer(group: dict, orders: dict[str, Order], info: dict, other_by_day: dict) -> GiftOffer:
    skus = sorted(group["skus"])
    inside = [
        o
        for o in orders.values()
        if group["start"] <= o.day <= group["end"] and any(sku in o.units for sku in skus)
    ]
    sales = sum(o.value for o in inside)
    other_orders = other_sales = 0.0
    day = group["start"]
    while day <= group["end"]:
        count, value = other_by_day.get(day, (0, 0.0))
        other_orders, other_sales = other_orders + count, other_sales + value
        day += timedelta(days=1)
    gift_aov, other_aov = aov(sales, len(inside)), aov(other_sales, int(other_orders))
    return GiftOffer(
        name=f"{group['type']} · {' + '.join(skus)}",
        gift_type=group["type"],
        skus=skus,
        titles=[info[sku].title for sku in skus],
        images=[info[sku].image_url for sku in skus],
        start=group["start"],
        end=group["end"],
        orders=len(inside),
        sales=sales,
        aov=gift_aov,
        other_aov=other_aov,
        aov_uplift=uplift(gift_aov, other_aov),
        units=sum(o.units.get(sku, 0) for o in inside for sku in skus),
    )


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
