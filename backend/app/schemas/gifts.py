"""Response shapes for the Gift products page (BOGOS gifts on Shopify orders)."""

from datetime import date

from pydantic import BaseModel, Field

from app.schemas.common import ComparisonPeriodInfo, DataStatus, KpiValue


class GiftKpis(BaseModel):
    gift_orders: KpiValue = Field(description="Shopify orders with at least one gift")
    gift_share: KpiValue = Field(description="Gift orders ÷ all Shopify orders (0.34 = 34%)")
    gift_sales: KpiValue = Field(description="Value of the gift orders, each order once")
    gift_aov: KpiValue = Field(description="Gift sales ÷ gift orders")
    other_aov: KpiValue = Field(description="Average value of Shopify orders without a gift")
    aov_uplift: KpiValue = Field(description="gift_aov ÷ other_aov − 1 (0.4 = 40% higher)")
    units_bonus_mini: KpiValue
    units_gwp: KpiValue
    units_unclassified: KpiValue = Field(description="$0 gift lines no rule could type")


class OfferGift(BaseModel):
    sku: str
    title: str | None = Field(description="Product name (orders or the gift list); None if unknown")
    image_url: str | None


class GiftOffer(BaseModel):
    """One BOGOS gift offer (or the untagged row), with what the orders show for it."""

    id: int | None = Field(description="BOGOS offer id; None = gifts without a BOGOS tag")
    name: str = Field(description="BOGOS offer name, e.g. 'GWP Nov 23 - Dec 25 43778 + 43817'")
    live: bool = Field(description="Switched on in BOGOS right now")
    gift_type: str = Field(description="GWP / Bonus Mini / Other, from the offer name")
    gifts: list[OfferGift] = Field(
        description="Gifts actually given (most first), else the codes in the offer name"
    )
    orders: int = Field(description="Orders in the chosen dates tagged with this offer by BOGOS")
    units: int
    sales: float = Field(description="Value of those orders, each order once")
    aov: float | None
    first_given: date | None = Field(description="First day its gifts were given (Sydney)")
    last_given: date | None = Field(description="Last day its gifts were given (Sydney)")


class GiftProduct(BaseModel):
    sku: str
    title: str
    gift_type: str
    image_url: str | None = Field(description="Public Shopify CDN image, from the gift list")
    units: int
    orders: int
    sales: float = Field(description="Value of the orders that got this gift (orders overlap)")
    aov: float | None


class GiftDay(BaseModel):
    day: date
    gift_orders: int
    other_orders: int
    gift_aov: float | None
    other_aov: float | None


class GiftsResponse(BaseModel):
    period: ComparisonPeriodInfo
    kpis: GiftKpis
    products: list[GiftProduct] = Field(description="One row per gift SKU, most units first")
    daily: list[GiftDay] = Field(description="Every day of the chosen period")
    notes: list[str]
    status: DataStatus


class OfferCounts(BaseModel):
    dates: int = Field(description="Offers given in the chosen dates or switched on now")
    live: int = Field(description="Offers switched on in BOGOS now")
    all: int = Field(description="Every BOGOS gift offer (+ the untagged row when used)")


class GiftOffersResponse(BaseModel):
    """One page of the Gift offers table (10 at a time; "Load more" asks for the next page)."""

    offers: list[GiftOffer] = Field(description="This page of offers, in table order")
    total: int = Field(description="Offers in the chosen view, all pages")
    next_offset: int | None = Field(description="Offset of the next page; None on the last page")
    counts: OfferCounts
    available: bool = Field(description="False when BOGOS could not be reached")
    notes: list[str]
