"""Response shapes for the Lifetime value page."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import ComparisonPeriodInfo, DataStatus, KpiValue


class SpendBand(BaseModel):
    label: str = Field(description='e.g. "$100–249"')
    customers: int
    customer_share: float = Field(description="Share of all buying customers (0.25 = 25%)")
    sales_share: float = Field(description="Share of all their spend")


class BuyerGroup(BaseModel):
    group: Literal["salons", "shopify", "both"]
    customers: int
    customer_share: float = Field(description="Share of everyone who has ever bought (0.25 = 25%)")
    avg_value: float = Field(description="Average spend per customer, all time")
    orders_per_customer: float
    lifespan_years: float


class AllCustomersSummary(BaseModel):
    customers: int = Field(description="Everyone who has ever bought")
    avg_value: float = Field(description="Total spend ÷ customers")
    median_value: float = Field(description="Middle customer's total spend")
    orders_per_customer: float
    avg_order_value: float = Field(description="Total spend ÷ orders")
    lifespan_years: float = Field(description="Years from first to last purchase, per customer")
    one_order_share: float = Field(description="Share who bought only once (0.42 = 42%)")


class LifetimeAllResponse(BaseModel):
    as_of: date
    summary: AllCustomersSummary
    bands: list[SpendBand] = Field(description="Lowest spend first")
    groups: list[BuyerGroup] = Field(description="Salons only, Shopify only, both")
    zero_spend_customers: int = Field(description="Bought but spent $0 (e.g. free items): no group")
    zero_spend_share: float = Field(
        description="Their share of everyone who has ever bought; with the groups it makes 100%"
    )
    status: DataStatus


class ActiveCustomersKpis(BaseModel):
    customers: KpiValue = Field(description="Customers who bought in the dates")
    avg_value: KpiValue = Field(description="Their average total spend up to the period end")
    median_value: KpiValue
    orders_per_customer: KpiValue = Field(description="Their orders up to the period end")
    avg_order_value: KpiValue = Field(description="Sales in the dates ÷ orders in the dates")
    lifespan_years: KpiValue
    one_order_share: KpiValue = Field(description="Share with only one order so far")


class LifetimeActiveResponse(BaseModel):
    period: ComparisonPeriodInfo
    kpis: ActiveCustomersKpis
    notes: list[str]
    status: DataStatus
