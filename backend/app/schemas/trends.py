"""Response shapes for the Trends page."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import ComparisonPeriodInfo, DataStatus, KpiValue

Channel = Literal["all", "salons", "online"]


class TrendMonth(BaseModel):
    month: date = Field(description="First day of the month")
    to_date: bool = Field(
        description=(
            "True when the month is only partly in the dates (e.g. in progress): "
            "compared with the same days last year"
        )
    )
    customers: KpiValue
    new_customers: KpiValue = Field(description="First-ever purchase in this channel")
    returning_customers: KpiValue = Field(description="Customers − new")
    new_with_contact: KpiValue = Field(description="New customers with email or phone")


class ChannelTrend(BaseModel):
    channel: Channel
    months: list[TrendMonth] = Field(description="Oldest first")


class TrendsResponse(BaseModel):
    period: ComparisonPeriodInfo
    start_month: date
    end_month: date
    channels: list[ChannelTrend]
    notes: list[str]
    status: DataStatus
