"""Trends page endpoints. URLs and parameters only; logic lives in services."""

from datetime import date

from fastapi import APIRouter, HTTPException
from pydantic import ValidationError

from app.routers.dependencies import FilterValues
from app.schemas.trends import TrendsResponse
from app.services.filters import TrendsFilters
from app.services.trends import get_trends

router = APIRouter(prefix="/trends", tags=["trends"])


@router.get("/monthly", response_model=TrendsResponse)
def trends_monthly(
    start_date: date,
    end_date: date,
    salon: FilterValues = None,
    data_source: FilterValues = None,
) -> TrendsResponse:
    """Customers, new and returning customers per month for all channels, salons and Shopify,
    each against the same dates last year. Repeat salon / data_source to pick several."""
    try:
        filters = TrendsFilters(
            start_date=start_date,
            end_date=end_date,
            salon=tuple(salon or ()),
            data_source=tuple(data_source or ()),
        )
    except ValidationError as err:
        messages = "; ".join(e["msg"].removeprefix("Value error, ") for e in err.errors())
        raise HTTPException(status_code=422, detail=messages) from err
    return get_trends(filters)
