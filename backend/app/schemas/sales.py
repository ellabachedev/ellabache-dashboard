"""Response shapes shared by the sales pages (Products, Treatments)."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import ComparisonPeriodInfo, DataStatus, KpiValue


class SalesKpis(BaseModel):
    revenue: KpiValue
    transactions: KpiValue
    aov: KpiValue = Field(description="Average order value = revenue / transactions")
    customers: KpiValue
    new_customers: KpiValue
    returning_customers: KpiValue
    new_customer_revenue: KpiValue
    returning_customer_revenue: KpiValue


class ChannelTotals(BaseModel):
    revenue: KpiValue = Field(description="Sales, with the same dates last year")
    orders: KpiValue = Field(description="Distinct orders")


class ChannelSplitResponse(BaseModel):
    period: ComparisonPeriodInfo
    total: ChannelTotals = Field(description="Salons + online")
    salons: ChannelTotals = Field(description="Shortcuts Enterprise + POS")
    online: ChannelTotals = Field(description="Shopify online store")
    status: DataStatus


class ItemRow(BaseModel):
    item_name: str | None
    revenue: float
    orders: int
    quantity: int


ItemSortField = Literal["revenue", "orders", "quantity", "item_name"]
SortDirection = Literal["asc", "desc"]


class ItemsTableResponse(BaseModel):
    start_date: date
    end_date: date
    rows: list[ItemRow]
    total_rows: int
    limit: int
    offset: int
    sort_by: ItemSortField
    sort_dir: SortDirection
    search: str
    status: DataStatus


BreakdownDimension = Literal["category", "state", "salon", "item"]


class BreakdownBar(BaseModel):
    label: str
    revenue: float
    share: float | None = Field(description="Share of the section's total revenue: 0.25 = 25%")


class BreakdownResponse(BaseModel):
    dimension: BreakdownDimension
    start_date: date
    end_date: date
    bars: list[BreakdownBar] = Field(description="Top groups, then 'Others' if any are left out")
    total_revenue: float
    status: DataStatus


class SalesMonth(BaseModel):
    month: date = Field(description="First day of the month")
    to_date: bool = Field(
        description="True for a month the dates cover only in part: compared with the same days"
    )
    revenue: KpiValue = Field(description="value = this month, previous = same month last year")


class SalesMonthlyResponse(BaseModel):
    start_month: date
    end_month: date
    months: list[SalesMonth] = Field(description="The last 13 months up to the end date")
    status: DataStatus
