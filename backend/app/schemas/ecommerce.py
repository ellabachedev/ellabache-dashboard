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
    orders_last_year: int
    revenue_last_year: float
    conversion_rate: float | None = Field(description="GA4 orders ÷ sessions (0.02 = 2%)")
    revenue_per_session: float | None = Field(
        description="GA4 revenue ÷ sessions: what a visit is worth"
    )
    revenue_share: float | None = Field(description="Share of all GA4 revenue in the dates")


class EcommerceChannelsResponse(BaseModel):
    period: ComparisonPeriodInfo
    rows: list[ChannelRow] = Field(description="Most sessions first")
    total_sessions: int
    total_bookings: int
    total_conversion_rate: float | None = Field(description="All GA4 orders ÷ all sessions")
    notes: list[str]
    status: DataStatus


class FunnelStep(BaseModel):
    key: str = Field(description="GA4 event name")
    label: str
    count: int = Field(description="widget_count + website_count")
    widget_count: int = Field(description="Events in the Shortcuts booking widget")
    website_count: int = Field(description="Events from Book now / salon buttons on the website")
    count_last_year: int
    share_of_clicks: float | None = Field(description="This step ÷ all 'Book now' clicks (step 1)")
    lost: int | None = Field(
        description="People who reached the step before but not this one (None for the first step; "
        "0 when this step is bigger, as people also start from other buttons)"
    )
    lost_share: float | None = Field(description="lost ÷ the step before (0.38 = 38% dropped)")


class BookNowButton(BaseModel):
    key: str = Field(description="GA4 event name")
    label: str = Field(description="Where the button is, in plain words")
    clicks: int
    share: float | None = Field(description="Share of all Book now clicks (0.71 = 71%)")


class BookingKpis(BaseModel):
    clicks: KpiValue = Field(description="'Book now' clicks on the booking widget")
    bookings: KpiValue = Field(description="Bookings completed on the widget")
    conversion_rate: KpiValue = Field(description="Bookings ÷ clicks; change in points")


class EcommerceBookingsResponse(BaseModel):
    period: ComparisonPeriodInfo
    kpis: BookingKpis
    steps: list[FunnelStep] = Field(description="Widget steps in order, first = Book now click")
    buttons: list[BookNowButton] = Field(description="Book now clicks per button, most used first")
    notes: list[str]
    status: DataStatus


class AdSpendKpis(BaseModel):
    all_ads: KpiValue = Field(description="All ad spend: Google + Meta + salon local ads")
    total: KpiValue = Field(description="Online ads: Google + Meta (used for the returns)")
    google: KpiValue = Field(description="Google Ads, without store-location and college campaigns")
    meta: KpiValue = Field(description="Meta Ads, 'Ella Baché Brand' ad account only")
    salon_local: KpiValue = Field(
        description="Google Ads 'Store Location' campaigns (one per salon), not in the total"
    )


class AdSpendMonth(BaseModel):
    month: date = Field(description="First day of the month")
    to_date: bool = Field(description="True when the month is only partly in the dates")
    google: float
    meta: float
    salon_local: float = Field(description="Salon local ads, not in total")
    total: float
    total_last_year: float = Field(description="Online ads, same month last year (same days)")
    all_ads: float = Field(description="Google + Meta + salon local ads")
    all_ads_last_year: float = Field(description="All ads, same month last year (same days)")


class EcommerceAdSpendResponse(BaseModel):
    period: ComparisonPeriodInfo
    kpis: AdSpendKpis
    months: list[AdSpendMonth] = Field(description="Oldest first")
    notes: list[str]
    status: DataStatus


class AdEfficiency(BaseModel):
    sales_per_ad_dollar: KpiValue = Field(description="Shopify total sales ÷ ad spend")
    ad_cost_per_order: KpiValue = Field(description="Ad spend ÷ Shopify orders")
    google_return: KpiValue = Field(description="GA4 Paid Search revenue ÷ Google Ads spend")
    meta_return: KpiValue = Field(description="GA4 Paid Social revenue ÷ Meta Ads spend")


class EcommerceAdEfficiencyResponse(BaseModel):
    period: ComparisonPeriodInfo
    efficiency: AdEfficiency | None = Field(description="None when the store or ad data is missing")
    notes: list[str]


class MonthValues(BaseModel):
    month: int = Field(description="1 = January … 12 = December")
    to_date: bool = Field(description="True for the month still in progress (part month)")
    orders: float | None
    total_sales: float | None
    average_order_value: float | None
    sessions: float | None
    conversion_rate: float | None


class YearLine(BaseModel):
    year: int
    months: list[MonthValues] = Field(description="Only months with data, January first")


class MonthHighlight(BaseModel):
    metric: str = Field(description="orders, total_sales, average_order_value or conversion_rate")
    month: date = Field(description="Latest complete month (first day)")
    value: KpiValue = Field(description="That month vs the same month last year")


class EcommerceMonthlyResponse(BaseModel):
    years: list[YearLine] = Field(description="Oldest year first; the last is the chosen end year")
    highlights: list[MonthHighlight]
    notes: list[str]
    status: DataStatus


class CustomerMix(BaseModel):
    """One month's online sales split into new and returning customers (Shopify, BigQuery)."""

    new_customers: int = Field(description="Customers - returning customers")
    returning_customers: int
    new_orders: int
    returning_orders: int
    new_sales: float
    returning_sales: float
    total_sales: float = Field(description="New + returning customer sales")
    new_aov: float | None = Field(description="New customer sales ÷ new customer orders")
    returning_aov: float | None
    returning_share: float | None = Field(description="Returning customer sales ÷ all sales")
    new_share: float | None = Field(description="New customer sales ÷ all sales")


class CustomerTypeMonth(BaseModel):
    month: date = Field(description="First day of the month")
    to_date: bool = Field(description="True for the month still in progress (part month)")
    all: CustomerMix = Field(description="All orders")
    without_gift: CustomerMix = Field(description="Gift-card lines left out")
    last_year_all: CustomerMix | None = Field(
        description="Same month last year (same days for the month in progress)"
    )
    last_year_without_gift: CustomerMix | None


class CustomerTypeHighlight(BaseModel):
    month: date = Field(description="Latest complete month (first day)")
    all: dict[str, KpiValue] = Field(description="CustomerMix field -> that month vs same month LY")
    without_gift: dict[str, KpiValue]


class EcommerceCustomerTypesResponse(BaseModel):
    months: list[CustomerTypeMonth] = Field(
        description="The chosen months (at least 13), oldest first"
    )
    highlight: CustomerTypeHighlight | None
    notes: list[str]
    status: DataStatus


class BookingMonth(BaseModel):
    month: date = Field(description="First day of the month")
    to_date: bool = Field(description="True for the month still in progress (part month)")
    widget_clicks: int = Field(description="Book now clicks in the Shortcuts booking widget")
    website_clicks: int = Field(description="Website Book now events (from 17 Sep 2026)")
    bookings: int = Field(description="shortcuts_booking_success events")
    booking_rate: float | None = Field(
        description="Bookings ÷ widget clicks (the score card's rate)"
    )
    booking_rate_all: float | None = Field(
        description="Bookings ÷ all Book now events (Looker's CR%; drops when website events start)"
    )


class BookingChannel(BaseModel):
    channel: str
    clicks: int = Field(description="Widget + website Book now events from this channel")
    bookings: int
    click_share: float | None
    booking_share: float | None


class EcommerceBookingTrendsResponse(BaseModel):
    months: list[BookingMonth] = Field(
        description="From Jul 2026 (or 12 months back), oldest first"
    )
    channels: list[BookingChannel] = Field(description="For the chosen dates, most clicks first")
    notes: list[str]
    status: DataStatus


class SessionMonth(BaseModel):
    """One month's website visits (GA4 sessions, visitors in Australia)."""

    month: int = Field(description="1 = January … 12 = December")
    to_date: bool = Field(description="True for the month still in progress (part month)")
    sessions: int


class SessionYear(BaseModel):
    year: int
    months: list[SessionMonth] = Field(description="Only months with data, January first")


class TrafficSessionsResponse(BaseModel):
    years: list[SessionYear] = Field(description="Oldest year first; the last is the end year")
    highlight: KpiValue = Field(description="Latest complete month vs the same month last year")
    highlight_month: date = Field(description="That month (first day)")
    notes: list[str]
    status: DataStatus


class PaidSearchTotals(BaseModel):
    """One campaign type's numbers for the chosen dates, vs the same dates last year."""

    campaign_type: str = Field(description="brand or non_brand")
    sales: KpiValue = Field(description="GA4 purchase revenue from Paid Search visits")
    spend: KpiValue = Field(description="Google Ads spend (BigQuery)")
    return_per_dollar: KpiValue = Field(description="Sales ÷ spend (e.g. 6.2 = $6.20 per $1)")


class PaidSearchMonth(BaseModel):
    month: date = Field(description="First day of the month")
    to_date: bool = Field(description="True for the month still in progress (part month)")
    brand_sales: float
    non_brand_sales: float
    unknown_sales: float = Field(description="Google Ads clicks with no campaign name in GA4")
    brand_spend: float
    non_brand_spend: float
    brand_return: float | None
    non_brand_return: float | None


class EcommercePaidSearchResponse(BaseModel):
    period: ComparisonPeriodInfo
    totals: list[PaidSearchTotals] = Field(description="Brand first, then non-brand")
    unknown_sales: KpiValue = Field(description="Paid Search sales with no campaign name")
    months: list[PaidSearchMonth] = Field(description="At least 12 months, ending at the end date")
    notes: list[str]
    status: DataStatus


class AdCampaignRow(BaseModel):
    """One Google Ads or Meta Ads campaign for the chosen dates, vs the same dates last year."""

    platform: str = Field(description="google, meta or salon_local (Google 'Store Location' ads)")
    campaign_id: str
    name: str = Field(description="Newest name in the dates")
    campaign_type: str = Field(description="brand, non_brand, catalogue, shopping, traffic …")
    type_label: str = Field(description="Plain-word type, e.g. 'Catalogue (DPA)'")
    spend: KpiValue
    sales: KpiValue = Field(
        description="Google Analytics purchase revenue (each sale counted once)"
    )
    return_per_dollar: KpiValue = Field(description="sales ÷ spend")
    platform_sales: float = Field(description="Sales the ad platform itself claims (generous)")
    platform_return: float | None = Field(description="platform_sales ÷ spend")
    sales_estimated: bool = Field(
        description="Meta only: several campaigns of this type, so their sales are split by spend"
    )
    flag: str | None = Field(description="not_for_sales, no_sales, below_one or None")


class AdPlatformTotals(BaseModel):
    platform: str
    spend: float
    sales: float = Field(description="Google Analytics sales of the listed campaigns")
    platform_sales: float
    return_per_dollar: float | None = Field(description="Sales ÷ spend of the listed campaigns")
    unmatched_sales: float = Field(
        description="Google Analytics sales from this platform's ads that match no listed campaign"
    )


class EcommerceAdCampaignsResponse(BaseModel):
    period: ComparisonPeriodInfo
    rows: list[AdCampaignRow] = Field(description="One page of campaigns, sorted as asked")
    total_rows: int = Field(description="Campaigns matching the search (all pages)")
    totals: list[AdPlatformTotals] = Field(description="Google first, then Meta (all campaigns)")
    notes: list[str]
    status: DataStatus


class StoreFunnelStep(BaseModel):
    key: str
    label: str
    sessions: KpiValue = Field(description="Visits (human sessions) that reached this step")
    of_visits: KpiValue = Field(
        description="Share of all visits (0.0787 = 7.87%); change in points"
    )
    of_previous: KpiValue | None = Field(
        description="Share of the step before that went on to this step; change in points"
    )
    lost: int | None = Field(description="Visits that reached the step before but not this one")
    lost_share: float | None = Field(description="lost ÷ visits at the step before")


class EcommerceFunnelResponse(BaseModel):
    period: ComparisonPeriodInfo
    steps: list[StoreFunnelStep]
    biggest_drop: str | None = Field(description="Key of the step that loses the largest share")
    notes: list[str]
    status: DataStatus


class FunnelRates(BaseModel):
    visits: int
    carts: int = Field(description="Visits that added to cart")
    checkouts: int = Field(description="Visits that reached checkout")
    purchases: int = Field(description="Visits that completed checkout")
    cart_rate: float | None = Field(description="carts ÷ visits")
    checkout_rate: float | None = Field(description="checkouts ÷ visits")
    bought_rate: float | None = Field(description="purchases ÷ visits (conversion rate)")
    cart_to_checkout: float | None = Field(description="checkouts ÷ carts")
    checkout_to_bought: float | None = Field(description="purchases ÷ checkouts")


class FunnelGroupRow(BaseModel):
    key: str
    label: str
    share_of_visits: float | None
    rates: FunnelRates
    bought_rate_last_year: float | None
    bought_rate_change: float | None = Field(description="Change in points (0.003 = +0.3 pts)")


class FunnelGroup(BaseModel):
    dimension: str = Field(description="device, source or landing")
    label: str
    rows: list[FunnelGroupRow]


class FunnelMonth(BaseModel):
    month: date
    to_date: bool
    rates: FunnelRates


class EcommerceFunnelDetailsResponse(BaseModel):
    period: ComparisonPeriodInfo
    groups: list[FunnelGroup]
    months: list[FunnelMonth]
    notes: list[str]
    status: DataStatus
