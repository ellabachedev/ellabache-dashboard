"""BOGOS gift offers: their names, which are switched on, and the gift codes in their names.

BOGOS only gives each offer an id, a name and on/off. The gift product codes (SKUs) are typed in
the name, e.g. "GWP Nov 23 - Dec 25 43778 + 43817", so they are read from there. The dates in the
names are typed by hand in many styles, so they are not used.
"""

import re
from dataclasses import dataclass

from app.cache import CachedValue, cached
from app.clients import bogos
from app.config import get_settings

# A product code = exactly 5 digits (a year such as 2026 has 4, so it is never taken as a code).
_CODE = re.compile(r"(?<!\d)\d{5}(?!\d)")


@dataclass(frozen=True)
class BogosOffer:
    id: int
    name: str
    live: bool
    skus: frozenset[str]


def get_offers() -> CachedValue[list[BogosOffer]]:
    """All BOGOS gift offers (cached: on/off changes are picked up within the recent-data time)."""
    return cached("bogos_gift_offers", get_settings().cache_ttl_recent_seconds, _fetch)


def _fetch() -> list[BogosOffer]:
    return [parse_offer(item) for item in bogos.get_gift_offers()]


def parse_offer(item: dict) -> BogosOffer:
    name = " ".join(str(item.get("title") or "").split())
    return BogosOffer(
        id=int(item.get("id") or 0),
        name=name,
        live=item.get("status") is True,
        skus=frozenset(_CODE.findall(name)),
    )
