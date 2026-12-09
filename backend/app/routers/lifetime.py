"""Lifetime value page endpoints. URLs and parameters only; logic lives in services."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.routers.dependencies import get_sales_filters
from app.schemas.lifetime import LifetimeActiveResponse, LifetimeAllResponse
from app.services.filters import SalesFilters
from app.services.lifetime_active import get_lifetime_active
from app.services.lifetime_all import get_lifetime_all

router = APIRouter(prefix="/lifetime", tags=["lifetime"])

Filters = Annotated[SalesFilters, Depends(get_sales_filters)]


@router.get("/all", response_model=LifetimeAllResponse)
def lifetime_all() -> LifetimeAllResponse:
    """Every customer who ever bought: value, orders, lifespan, spend bands, where they buy."""
    return get_lifetime_all()


@router.get("/active", response_model=LifetimeActiveResponse)
def lifetime_active(filters: Filters) -> LifetimeActiveResponse:
    """Customers who bought in the dates (salon / state / data_source filters), vs last year."""
    return get_lifetime_active(filters)
