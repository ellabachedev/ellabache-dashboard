"""Salons Year on Year page endpoints. URLs and parameters only; logic lives in services."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.routers.dependencies import get_sales_filters
from app.schemas.salons import SalonsMonthlyResponse, SalonsSummaryResponse
from app.services.filters import SalesFilters
from app.services.salons_monthly import get_salons_monthly
from app.services.salons_summary import get_salons_summary

router = APIRouter(prefix="/salons", tags=["salons"])

Filters = Annotated[SalesFilters, Depends(get_sales_filters)]


@router.get("/summary", response_model=SalonsSummaryResponse)
def salons_summary(filters: Filters) -> SalonsSummaryResponse:
    """Customers, new and returning: all salons, active / inactive, and each salon, vs last year."""
    return get_salons_summary(filters)


@router.get("/monthly", response_model=SalonsMonthlyResponse)
def salons_monthly(filters: Filters) -> SalonsMonthlyResponse:
    """12 complete months of customers (all chosen salons), each with the same month last year."""
    return get_salons_monthly(filters)
