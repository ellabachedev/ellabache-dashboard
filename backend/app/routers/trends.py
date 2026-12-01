"""Trends page endpoints. URLs and parameters only; logic lives in services."""

from datetime import date

from fastapi import APIRouter, HTTPException

from app.schemas.trends import TrendsResponse
from app.services.trends import get_trends

router = APIRouter(prefix="/trends", tags=["trends"])


@router.get("/monthly", response_model=TrendsResponse)
def trends_monthly(start_month: date, end_month: date) -> TrendsResponse:
    """Customers, new and returning customers per month for all channels, salons and online.

    Any day in a month selects that month (e.g. 2024-01-15 = January 2024).
    """
    try:
        return get_trends(start_month, end_month)
    except ValueError as err:
        raise HTTPException(status_code=422, detail=str(err)) from err
