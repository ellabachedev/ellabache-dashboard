"""Gift products page, "Gift offers" table: one page of BOGOS offers at a time.

BOGOS has no paging, so all offers are read once (cached) and the rows are built from the cached
orders; this endpoint only returns the asked slice (e.g. offset 10, limit 10 = rows 11-20), so the
page shows the first 10 and "Load more" fetches the next 10.
"""

from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.clients.bigquery import DataSourceError
from app.config import get_settings
from app.schemas.gifts import GiftOffersResponse, OfferCounts
from app.services import bogos_offers, gifts
from app.services import gifts_calc as calc
from app.services.filters import SalesFilters
from app.services.gifts_offers import VIEWS, offer_rows, pick

BOGOS_UNAVAILABLE = "BOGOS could not be reached, so the gift offers are not shown."
BOGOS_STALE = "BOGOS could not be reached; offers are from the last successful check."


def get_gift_offers(
    filters: SalesFilters, gift_types: tuple[str, ...], view: str, offset: int, limit: int
) -> GiftOffersResponse:
    try:
        bogos = bogos_offers.get_offers()
    except DataSourceError:
        return GiftOffersResponse(
            offers=[],
            total=0,
            next_offset=None,
            counts=OfferCounts(dates=0, live=0, all=0),
            available=False,
            notes=[BOGOS_UNAVAILABLE],
        )

    _, lines, _ = gifts.load(filters)
    now_lines = [
        r
        for r in lines.value
        if r["period"] == "current" and (not gift_types or r["gift_type"] in gift_types)
    ]
    catalog = cached("gift_catalog", get_settings().cache_ttl_reference_seconds, _run_catalog)
    names = {r["sku"]: (r["title"], r["image_url"]) for r in catalog.value}
    rows = offer_rows(
        calc.orders_from_lines(now_lines), calc.sku_info(now_lines), bogos.value, names
    )
    # Gift type filter: only offers of the chosen types (the untagged row is already limited)
    rows = [r for r in rows if not gift_types or r.gift_type in gift_types or r.id is None]

    chosen = pick(rows, view)
    end = offset + limit
    return GiftOffersResponse(
        offers=chosen[offset:end],
        total=len(chosen),
        next_offset=end if end < len(chosen) else None,
        counts=OfferCounts(**{v: len(pick(rows, v)) for v in VIEWS}),
        available=True,
        notes=[BOGOS_STALE] if bogos.stale else [],
    )


def _run_catalog() -> list[dict[str, Any]]:
    """Name and photo of every gift in the gift list, for offers not given in the dates."""
    sql = bq.load_sql("gifts/gift_catalog.sql").format(
        gift_products=bq.table(gifts.TABLES["gift_products"])
    )
    return bq.run_query(sql, [], label="gifts_gift_catalog")
