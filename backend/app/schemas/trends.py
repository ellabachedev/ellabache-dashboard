"""Response shapes for the Trends page."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import DataStatus, KpiValue

Channel = Literal["all", "salons", "online"]


class TrendMonth(BaseModel):
    month: date = Field(description="First day of the month")
    to_date: bool = Field(description="True for the month still in progress (not a full month)")
    customers: KpiValue
    new_customers: KpiValue
    returning_customers: KpiValue


class ChannelTrend(BaseModel):
    channel: Channel
    months: list[TrendMonth] = Field(description="Oldest first")


class TrendsResponse(BaseModel):
    start_month: date
    end_month: date
    channels: list[ChannelTrend]
    notes: list[str]
    status: DataStatus
