"""Gift products page, "Gift offers" table: one row per BOGOS gift offer, with what the orders show.

The offers, their names and on/off come from the BOGOS API (read-only). Which orders an offer got
comes from the order itself: BOGOS writes the ids of the offers that applied into the order note
attribute "__bogos_tracking" (gift_lines.sql). Checked 9 Dec 2026 against BOGOS's own report:
same orders and sales per offer. So:
- an order counts for every offer in its tag (an order with two offers counts for both, like BOGOS);
- units: the tag does not say which gift line came from which offer, so each gift goes to the
  tagged offer whose name holds its product code; gifts left over go to the one tagged offer
  without any (e.g. an offer whose gifts were changed but not its name), else stay unassigned;
- orders with gifts but no tag go to one "without a BOGOS offer tag" row.
"""

from collections import defaultdict

from app.schemas.gifts import GiftOffer, OfferGift
from app.services import gifts_calc as calc
from app.services.bogos_offers import BogosOffer

UNTAGGED = "Gifts without a BOGOS offer tag"
VIEWS = ("dates", "live", "all")

Given = list[tuple[calc.Order, set[str]]]  # the orders an offer got, with the gifts that were its


def pick(rows: list[GiftOffer], view: str) -> list[GiftOffer]:
    """The rows of one view, in table order.
    dates = given in the chosen dates or switched on now; live = switched on now; all = every offer.
    Order: switched on first, then most orders (then newest); the untagged row always last."""

    def shown(row: GiftOffer) -> bool:
        if row.id is None:
            return row.orders > 0 and view != "live"
        return {"dates": row.orders > 0 or row.live, "live": row.live, "all": True}[view]

    # sorted() keeps the newest-first order of offer_rows for equal keys
    return sorted(
        (r for r in rows if shown(r)), key=lambda r: (r.id is None, not r.live, -r.orders)
    )


def gift_type_of(name: str) -> str:
    """The gift type from the BOGOS offer name ("GWP …", "Bonus Mini …")."""
    lowered = name.lower()
    if "gwp" in lowered:
        return "GWP"
    if any(word in lowered for word in ("bonus", "mini", "sample")):
        return "Bonus Mini"
    return "Other"


def split_gifts(order: calc.Order, by_id: dict[int, BogosOffer]) -> dict[int, set[str]]:
    """Which of the order's gifts belong to each offer in its tag (see the module note)."""
    left = set(order.units)
    found: dict[int, set[str]] = {offer_id: set() for offer_id in order.offer_ids}
    for offer_id in sorted(order.offer_ids):
        codes = by_id[offer_id].skus if offer_id in by_id else frozenset()
        found[offer_id] |= left & codes
        left -= codes
    without = [offer_id for offer_id, skus in found.items() if not skus]
    if left and len(without) == 1:
        found[without[0]] |= left
    return found


def offer_rows(
    orders: dict[str, calc.Order],
    info: dict[str, calc.SkuInfo],
    bogos: list[BogosOffer],
    catalog: dict[str, tuple[str | None, str | None]],
) -> list[GiftOffer]:
    """Every BOGOS offer (switched on first, then newest), offers in the tags that BOGOS no longer
    lists, then the untagged row if needed.
    catalog: sku -> (name, image) from the gift list, for gifts not given in these dates."""
    by_id = {o.id: o for o in bogos}
    given: dict[int | None, Given] = defaultdict(list)
    for order in orders.values():
        if not order.offer_ids:
            given[None].append((order, set(order.units)))
            continue
        for offer_id, skus in split_gifts(order, by_id).items():
            given[offer_id].append((order, skus))

    ordered = sorted(bogos, key=lambda o: (o.live, o.id), reverse=True)
    rows = [_row(o.id, o.name, o.live, o.skus, given.get(o.id, []), info, catalog) for o in ordered]
    for offer_id in sorted((i for i in given if i is not None and i not in by_id), reverse=True):
        name = f"BOGOS offer {offer_id} (no longer in BOGOS)"
        rows.append(_row(offer_id, name, False, frozenset(), given[offer_id], info, catalog))
    if given.get(None):
        rows.append(_row(None, UNTAGGED, False, frozenset(), given[None], info, catalog))
    return rows


def _row(
    offer_id: int | None,
    name: str,
    live: bool,
    codes: frozenset[str],
    given: Given,
    info: dict[str, calc.SkuInfo],
    catalog: dict[str, tuple[str | None, str | None]],
) -> GiftOffer:
    days = [order.day for order, _ in given]
    sales = sum(order.value for order, _ in given)
    units: dict[str, int] = defaultdict(int)
    for order, skus in given:
        for sku in skus:
            units[sku] += order.units.get(sku, 0)
    # The gifts actually given (most first); else the codes in the BOGOS name
    skus = sorted(units, key=lambda s: (-units[s], s)) if units else sorted(codes)
    types = {info[sku].gift_type for sku in units if sku in info}
    gift_type = gift_type_of(name) if offer_id is not None else "Other"
    if gift_type == "Other" and len(types) == 1:
        gift_type = types.pop()
    return GiftOffer(
        id=offer_id,
        name=name,
        live=live,
        gift_type=gift_type,
        gifts=[_gift(sku, info, catalog) for sku in skus],
        orders=len(given),
        units=sum(units.values()),
        sales=sales,
        aov=calc.aov(sales, len(given)),
        first_given=min(days) if days else None,
        last_given=max(days) if days else None,
    )


def _gift(
    sku: str, info: dict[str, calc.SkuInfo], catalog: dict[str, tuple[str | None, str | None]]
) -> OfferGift:
    title, image = catalog.get(sku, (None, None))
    if sku in info:
        title, image = info[sku].title, info[sku].image_url or image
    return OfferGift(sku=sku, title=title, image_url=image)
