"""Response shapes for the Trends page."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import ComparisonPeriodInfo, DataStatus, KpiValue

Channel = Literal["all", "salons", "online"]


class TrendCounts(BaseModel):
    customers: KpiValue
    new_customers: KpiValue = Field(description="First-ever purchase in this channel")
    returning_customers: KpiValue = Field(description="Customers − new")
    new_with_contact: KpiValue = Field(description="New customers with email or phone")


class TrendMonth(TrendCounts):
    month: date = Field(description="First day of the month")
    to_date: bool = Field(
        description=(
            "True when the month is only partly in the dates (e.g. in progress): "
            "compared with the same days last year"
        )
    )


class ChannelTrend(BaseModel):
    channel: Channel
    totals: TrendCounts = Field(
        description="The chosen dates vs the same dates last year (score cards)"
    )
    months: list[TrendMonth] = Field(
        description="The last 13 months up to the end date, oldest first (chart and table)"
    )


class TrendsResponse(BaseModel):
    period: ComparisonPeriodInfo
    start_month: date = Field(description="First month of the chart (13 months up to the end date)")
    end_month: date
    channels: list[ChannelTrend]
    notes: list[str]
    status: DataStatus
