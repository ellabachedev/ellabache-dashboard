"""Response shapes for the Ecommerce channels page (Shopify, GA4 and ad spend)."""

from datetime import date

from pydantic import BaseModel, Field

from app.schemas.common import ComparisonPeriodInfo, DataStatus, KpiValue


class StoreKpis(BaseModel):
    sessions: KpiValue = Field(description="Shopify online store sessions (visits)")
    orders: KpiValue
    total_sales: KpiValue = Field(description="Shopify 'Total sales' (after discounts and returns)")
    average_order_value: KpiValue = Field(description="Shopify's own average order value")
    conversion_rate: KpiValue = Field(
        description="Share of sessions that ended in an order (0.02 = 2%); change in points"
    )


class EcommerceStoreResponse(BaseModel):
    period: ComparisonPeriodInfo
    kpis: StoreKpis
    notes: list[str]
    status: DataStatus


class ChannelRow(BaseModel):
    channel: str = Field(description="GA4 'EB Channel Grouping' (the one Looker uses)")
    sessions: int
    sessions_last_year: int
    sessions_change: float | None = Field(description="Ratio: 0.05 = +5%")
    share: float | None = Field(description="Share of all sessions in the dates")
    orders: int = Field(description="GA4 purchases (GA4 misses some orders)")
    revenue: float = Field(description="GA4 purchase revenue")
    bookings: int = Field(description="Online treatment bookings (GA4 booking success events)")


class EcommerceChannelsResponse(BaseModel):
    period: ComparisonPeriodInfo
    rows: list[ChannelRow] = Field(description="Most sessions first")
    total_sessions: int
    total_bookings: int
    notes: list[str]
    status: DataStatus


class FunnelStep(BaseModel):
    key: str = Field(description="GA4 event name")
    label: str
    count: int
    count_last_year: int
    share_of_clicks: float | None = Field(description="This step ÷ 'Book now' clicks")


class BookingKpis(BaseModel):
    clicks: KpiValue = Field(description="'Book now' clicks on the booking widget")
    bookings: KpiValue = Field(description="Bookings completed on the widget")
    conversion_rate: KpiValue = Field(description="Bookings ÷ clicks; change in points")


class EcommerceBookingsResponse(BaseModel):
    period: ComparisonPeriodInfo
    kpis: BookingKpis
    steps: list[FunnelStep] = Field(description="Widget steps in order, first = Book now click")
    notes: list[str]
    status: DataStatus


class AdSpendKpis(BaseModel):
    total: KpiValue
    google: KpiValue = Field(description="Google Ads, without store-location and college campaigns")
    meta: KpiValue = Field(description="Meta Ads, 'Ella Baché Brand' ad account only")


class AdSpendMonth(BaseModel):
    month: date = Field(description="First day of the month")
    to_date: bool = Field(description="True when the month is only partly in the dates")
    google: float
    meta: float
    total: float
    total_last_year: float = Field(description="Same month last year (same days if part month)")


class EcommerceAdSpendResponse(BaseModel):
    period: ComparisonPeriodInfo
    kpis: AdSpendKpis
    months: list[AdSpendMonth] = Field(description="Oldest first")
    notes: list[str]
    status: DataStatus
