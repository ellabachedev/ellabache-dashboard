"""Ecommerce channels page endpoints. URLs and parameters only; logic lives in services.

One endpoint per data source, so a slow or broken source only affects its own section.
"""

from datetime import date

from fastapi import APIRouter, HTTPException
from pydantic import ValidationError

from app.schemas.ecommerce import (
    EcommerceAdSpendResponse,
    EcommerceBookingsResponse,
    EcommerceChannelsResponse,
    EcommerceStoreResponse,
)
from app.services.ecommerce_ad_spend import get_ad_spend
from app.services.ecommerce_bookings import get_bookings
from app.services.ecommerce_channels import get_channels
from app.services.ecommerce_store import get_store
from app.services.filters import EcommerceFilters

router = APIRouter(prefix="/ecommerce", tags=["ecommerce"])


def _filters(start_date: date, end_date: date) -> EcommerceFilters:
    try:
        return EcommerceFilters(start_date=start_date, end_date=end_date)
    except ValidationError as err:
        messages = "; ".join(e["msg"].removeprefix("Value error, ") for e in err.errors())
        raise HTTPException(status_code=422, detail=messages) from err


@router.get("/store", response_model=EcommerceStoreResponse)
def ecommerce_store(start_date: date, end_date: date) -> EcommerceStoreResponse:
    """Shopify online store: sessions, orders, sales, AOV, conversion rate, vs last year."""
    return get_store(_filters(start_date, end_date))


@router.get("/channels", response_model=EcommerceChannelsResponse)
def ecommerce_channels(start_date: date, end_date: date) -> EcommerceChannelsResponse:
    """GA4 visits, orders and bookings per channel (EB Channel Grouping)."""
    return get_channels(_filters(start_date, end_date))


@router.get("/bookings", response_model=EcommerceBookingsResponse)
def ecommerce_bookings(start_date: date, end_date: date) -> EcommerceBookingsResponse:
    """GA4 booking widget steps and booking conversion rate."""
    return get_bookings(_filters(start_date, end_date))


@router.get("/ad-spend", response_model=EcommerceAdSpendResponse)
def ecommerce_ad_spend(start_date: date, end_date: date) -> EcommerceAdSpendResponse:
    """Google Ads and Meta Ads spend for the dates and per month, vs last year."""
    return get_ad_spend(_filters(start_date, end_date))
