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


class GiftOffer(BaseModel):
    name: str = Field(description="Gift type and SKUs, e.g. 'Bonus Mini · 43210 + 43277'")
    gift_type: str
    skus: list[str]
    titles: list[str]
    images: list[str | None] = Field(description="Product image per SKU (same order), if known")
    start: date = Field(description="First day these gifts were given (Sydney)")
    end: date = Field(description="Last day these gifts were given (Sydney)")
    orders: int = Field(description="Orders that got one of these gifts in these dates")
    sales: float
    aov: float | None
    other_aov: float | None = Field(description="AOV of orders without any gift, same dates")
    aov_uplift: float | None
    units: int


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
    offers: list[GiftOffer] = Field(description="Offers worked out from the data, newest first")
    products: list[GiftProduct] = Field(description="One row per gift SKU, most units first")
    daily: list[GiftDay] = Field(description="Every day of the chosen period")
    notes: list[str]
    status: DataStatus
