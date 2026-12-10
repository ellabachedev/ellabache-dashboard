"""Gift products page endpoint. URLs and parameters only; logic lives in services."""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query

from app.routers.dependencies import get_sales_filters
from app.schemas.gifts import GiftOffersResponse, GiftsResponse
from app.services.filters import SalesFilters
from app.services.gifts import get_gifts
from app.services.gifts_offers_page import get_gift_offers

router = APIRouter(prefix="/gifts", tags=["gifts"])

Filters = Annotated[SalesFilters, Depends(get_sales_filters)]


GiftType = Literal["Bonus Mini", "GWP", "Unclassified"]


@router.get("/summary", response_model=GiftsResponse)
def gifts_summary(
    filters: Filters, gift_type: Annotated[list[GiftType] | None, Query()] = None
) -> GiftsResponse:
    """Gift (BOGOS) orders on Shopify: score cards, gift products and daily figures.

    Uses the dates and gift_type (repeat it to pick several, e.g. ?gift_type=GWP; none = all).
    "Without a gift" always means orders with no gift of any type.
    """
    return get_gifts(filters, tuple(gift_type or ()))


@router.get("/offers", response_model=GiftOffersResponse)
def gifts_offers(
    filters: Filters,
    gift_type: Annotated[list[GiftType] | None, Query()] = None,
    view: Literal["dates", "live", "all"] = "dates",
    offset: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
) -> GiftOffersResponse:
    """One page of BOGOS gift offers with their order numbers (offset 0, limit 10 = rows 1-10).

    view: dates = given in the dates or on now (default), live = on now, all = every offer.
    """
    return get_gift_offers(filters, tuple(gift_type or ()), view, offset, limit)
