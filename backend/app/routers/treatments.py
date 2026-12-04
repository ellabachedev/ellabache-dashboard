"""Customer Sales – Treatments page endpoints. URLs and parameters only; logic lives in services."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.routers.dependencies import get_sales_filters
from app.routers.sales_lists import add_sales_list_routes
from app.schemas.treatments import (
    AddOnRateResponse,
    NewCustomerTreatmentsResponse,
    TreatmentsKpisResponse,
)
from app.services.filters import SalesFilters
from app.services.sales_kpis import get_treatments_kpis
from app.services.treatments_add_on import get_add_on_rate
from app.services.treatments_new_customers import get_new_customer_treatments

router = APIRouter(prefix="/treatments", tags=["treatments"])

Filters = Annotated[SalesFilters, Depends(get_sales_filters)]


@router.get("/kpis", response_model=TreatmentsKpisResponse)
def treatments_kpis(
    filters: Filters, align_to_complete_data: bool = True
) -> TreatmentsKpisResponse:
    """KPI cards (Total + Treatments) with year-on-year change."""
    return get_treatments_kpis(filters, align_to_complete_data)


@router.get("/add-on-rate", response_model=AddOnRateResponse)
def treatments_add_on_rate(filters: Filters) -> AddOnRateResponse:
    """Product add-on rate (treatment visits that also bought a retail product), by category."""
    return get_add_on_rate(filters)


@router.get("/new-customer-treatments", response_model=NewCustomerTreatmentsResponse)
def treatments_new_customer_treatments(filters: Filters) -> NewCustomerTreatmentsResponse:
    """First treatments of new customers with email/phone (aggregates only)."""
    return get_new_customer_treatments(filters)


# /treatments/items and /treatments/breakdown (shared with the Products page)
add_sales_list_routes(router, "treatments")
