"""Customer Sales – Products page endpoints. URLs and parameters only; logic lives in services."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.routers.dependencies import get_sales_filters
from app.routers.sales_lists import add_sales_list_routes
from app.schemas.products import GiftCardsResponse, ProductsKpisResponse
from app.services.filters import SalesFilters
from app.services.products_gift_cards import get_gift_cards
from app.services.sales_kpis import get_products_kpis

router = APIRouter(prefix="/products", tags=["products"])

Filters = Annotated[SalesFilters, Depends(get_sales_filters)]


@router.get("/kpis", response_model=ProductsKpisResponse)
def products_kpis(filters: Filters, align_to_complete_data: bool = True) -> ProductsKpisResponse:
    """KPI cards with year-on-year change.

    align_to_complete_data=false compares exactly the requested dates (as Looker does), even if
    the newest day has no salon data yet.
    """
    return get_products_kpis(filters, align_to_complete_data)


# /products/items and /products/breakdown (shared with the Treatments page)
add_sales_list_routes(router, "products")


@router.get("/gift-cards", response_model=GiftCardsResponse)
def products_gift_cards(filters: Filters) -> GiftCardsResponse:
    """Shopify gift card sales per gift card value (aggregates, no customer details)."""
    return get_gift_cards(filters)
