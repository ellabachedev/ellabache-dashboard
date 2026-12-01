"""Customer Sales – Treatments page endpoints. URLs and parameters only; logic lives in services."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.routers.dependencies import get_sales_filters
from app.routers.sales_lists import add_sales_list_routes
from app.schemas.treatments import TreatmentsKpisResponse
from app.services.filters import SalesFilters
from app.services.sales_kpis import get_treatments_kpis

router = APIRouter(prefix="/treatments", tags=["treatments"])

Filters = Annotated[SalesFilters, Depends(get_sales_filters)]


@router.get("/kpis", response_model=TreatmentsKpisResponse)
def treatments_kpis(
    filters: Filters, align_to_complete_data: bool = True
) -> TreatmentsKpisResponse:
    """KPI cards (Total + Treatments) with year-on-year change."""
    return get_treatments_kpis(filters, align_to_complete_data)


# /treatments/items and /treatments/breakdown (shared with the Products page)
add_sales_list_routes(router, "treatments")
