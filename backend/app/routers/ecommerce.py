"""Ecommerce channels page endpoints. URLs and parameters only; logic lives in services.

One endpoint per data source, so a slow or broken source only affects its own section.
"""

from datetime import date
from typing import Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import ValidationError

from app.schemas.ecommerce import (
    EcommerceAdCampaignsResponse,
    EcommerceAdEfficiencyResponse,
    EcommerceAdSpendResponse,
    EcommerceBookingsResponse,
    EcommerceBookingTrendsResponse,
    EcommerceChannelsResponse,
    EcommerceCustomerTypesResponse,
    EcommerceFunnelDetailsResponse,
    EcommerceFunnelResponse,
    EcommerceMonthlyResponse,
    EcommercePaidSearchResponse,
    EcommerceStoreResponse,
    TrafficSessionsResponse,
)
from app.services.ad_campaigns import get_ad_campaigns
from app.services.ecommerce_ad_spend import get_ad_spend
from app.services.ecommerce_booking_trends import get_booking_trends
from app.services.ecommerce_bookings import get_bookings
from app.services.ecommerce_channels import get_channels
from app.services.ecommerce_customer_types import get_customer_types
from app.services.ecommerce_efficiency import get_ad_efficiency
from app.services.ecommerce_funnel import get_funnel
from app.services.ecommerce_funnel_details import get_funnel_details
from app.services.ecommerce_monthly import get_monthly
from app.services.ecommerce_store import get_store
from app.services.filters import EcommerceFilters
from app.services.ga4_reports import Country
from app.services.paid_search import get_paid_search
from app.services.traffic_sessions import get_traffic_sessions

router = APIRouter(prefix="/ecommerce", tags=["ecommerce"])


def _filters(start_date: date, end_date: date) -> EcommerceFilters:
    try:
        return EcommerceFilters(start_date=start_date, end_date=end_date)
    except ValidationError as err:
        messages = "; ".join(e["msg"].removeprefix("Value error, ") for e in err.errors())
        raise HTTPException(status_code=422, detail=messages) from err


@router.get("/funnel", response_model=EcommerceFunnelResponse)
def ecommerce_funnel(
    start_date: date,
    end_date: date,
    device: Literal["all", "mobile", "desktop", "tablet"] = "all",
    country: Country = "australia",
) -> EcommerceFunnelResponse:
    """Shopify visit-to-purchase steps: visits, looked around, cart, checkout, bought."""
    return get_funnel(_filters(start_date, end_date), device, country)


@router.get("/funnel-details", response_model=EcommerceFunnelDetailsResponse)
def ecommerce_funnel_details(
    start_date: date, end_date: date, country: Country = "australia"
) -> EcommerceFunnelDetailsResponse:
    """Funnel step rates per month, and splits by device / source / landing page."""
    return get_funnel_details(_filters(start_date, end_date), country)


@router.get("/store", response_model=EcommerceStoreResponse)
def ecommerce_store(
    start_date: date, end_date: date, country: Country = "australia"
) -> EcommerceStoreResponse:
    """Shopify online store: sessions, orders, sales, AOV, conversion rate, vs last year."""
    return get_store(_filters(start_date, end_date), country)


@router.get("/channels", response_model=EcommerceChannelsResponse)
def ecommerce_channels(
    start_date: date, end_date: date, country: Country = "australia"
) -> EcommerceChannelsResponse:
    """GA4 visits, orders and bookings per channel (EB Channel Grouping); Australia or all."""
    return get_channels(_filters(start_date, end_date), country)


@router.get("/bookings", response_model=EcommerceBookingsResponse)
def ecommerce_bookings(start_date: date, end_date: date) -> EcommerceBookingsResponse:
    """GA4 booking widget steps and booking conversion rate."""
    return get_bookings(_filters(start_date, end_date))


@router.get("/booking-trends", response_model=EcommerceBookingTrendsResponse)
def ecommerce_booking_trends(start_date: date, end_date: date) -> EcommerceBookingTrendsResponse:
    """GA4 Book now clicks, bookings and booking rate per month, and by channel for the dates."""
    return get_booking_trends(_filters(start_date, end_date))


@router.get("/ad-spend", response_model=EcommerceAdSpendResponse)
def ecommerce_ad_spend(start_date: date, end_date: date) -> EcommerceAdSpendResponse:
    """Google Ads and Meta Ads spend for the dates and per month, vs last year."""
    return get_ad_spend(_filters(start_date, end_date))


@router.get("/ad-efficiency", response_model=EcommerceAdEfficiencyResponse)
def ecommerce_ad_efficiency(start_date: date, end_date: date) -> EcommerceAdEfficiencyResponse:
    """Sales per $1 of ads, ad spend per order, Google and Meta return per $1, vs last year."""
    return get_ad_efficiency(_filters(start_date, end_date))


@router.get("/ad-campaigns", response_model=EcommerceAdCampaignsResponse)
def ecommerce_ad_campaigns(
    start_date: date,
    end_date: date,
    sort_by: Literal["name", "spend", "sales", "return_per_dollar", "platform_sales"] = "spend",
    sort_dir: Literal["asc", "desc"] = "desc",
    search: str | None = Query(default=None, max_length=100),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=15, ge=1, le=100),
    platform: Literal["all", "google", "meta", "salon_local"] = "all",
) -> EcommerceAdCampaignsResponse:
    """Google Ads and Meta Ads campaigns: spend, GA4 sales, return per $1, platform's own sales."""
    return get_ad_campaigns(
        _filters(start_date, end_date), sort_by, sort_dir, search, offset, limit, platform
    )


@router.get("/paid-search", response_model=EcommercePaidSearchResponse)
def ecommerce_paid_search(start_date: date, end_date: date) -> EcommercePaidSearchResponse:
    """Google Ads brand vs non-brand search: GA4 sales, Google Ads spend, return per $1."""
    return get_paid_search(_filters(start_date, end_date))


@router.get("/monthly", response_model=EcommerceMonthlyResponse)
def ecommerce_monthly(
    start_date: date, end_date: date, country: Country = "australia"
) -> EcommerceMonthlyResponse:
    """Shopify revenue, orders, AOV and conversion per month: the end date's year and 2 before."""
    return get_monthly(_filters(start_date, end_date), country)


@router.get("/traffic-sessions", response_model=TrafficSessionsResponse)
def traffic_sessions(
    start_date: date, end_date: date, country: Country = "australia"
) -> TrafficSessionsResponse:
    """GA4 website visits per month (Australia or all): the end date's year and the 2 before."""
    return get_traffic_sessions(_filters(start_date, end_date), country)


@router.get("/customer-types", response_model=EcommerceCustomerTypesResponse)
def ecommerce_customer_types(start_date: date, end_date: date) -> EcommerceCustomerTypesResponse:
    """Shopify sales, orders and customers per month: new vs returning, with/without gift cards."""
    return get_customer_types(_filters(start_date, end_date))
