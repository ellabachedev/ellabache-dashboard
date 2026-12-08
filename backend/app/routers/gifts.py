"""Gift products page endpoint. URLs and parameters only; logic lives in services."""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query

from app.routers.dependencies import get_sales_filters
from app.schemas.gifts import GiftsResponse
from app.services.filters import SalesFilters
from app.services.gifts import get_gifts

router = APIRouter(prefix="/gifts", tags=["gifts"])

Filters = Annotated[SalesFilters, Depends(get_sales_filters)]


GiftType = Literal["Bonus Mini", "GWP", "Unclassified"]


@router.get("/summary", response_model=GiftsResponse)
def gifts_summary(
    filters: Filters, gift_type: Annotated[list[GiftType] | None, Query()] = None
) -> GiftsResponse:
    """Gift (BOGOS) orders on Shopify: score cards, offers, gift products and daily figures.

    Uses the dates and gift_type (repeat it to pick several, e.g. ?gift_type=GWP; none = all).
    "Without a gift" always means orders with no gift of any type.
    """
    return get_gifts(filters, tuple(gift_type or ()))
