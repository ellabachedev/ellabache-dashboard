"""Response shapes for the NPS over time page."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import ComparisonPeriodInfo, DataStatus, KpiValue

Category = Literal["promoter", "passive", "detractor"]


class NpsMonth(BaseModel):
    month: date = Field(description="First day of the month")
    to_date: bool = Field(description="True when the month is only partly in the dates")
    responses: int
    promoters: int
    passives: int
    detractors: int
    nps: int | None = Field(description="(promoters − detractors) ÷ answers × 100, rounded")
    nps_last_year: int | None = Field(description="Same month last year (same days if part month)")
    responses_last_year: int


class NpsSummary(BaseModel):
    nps: KpiValue = Field(description="NPS over all answers in the dates; change in points (−2)")
    responses: KpiValue = Field(description="Change as a ratio, like other pages")
    promoter_share: KpiValue = Field(
        description="0.8 = 80% of answers scored 9-10; change in share points (0.01 = 1 point)"
    )
    passive_share: KpiValue
    detractor_share: KpiValue


class NpsOverviewResponse(BaseModel):
    period: ComparisonPeriodInfo
    summary: NpsSummary
    months: list[NpsMonth] = Field(description="Oldest first; months with no answers included")
    notes: list[str]
    status: DataStatus


class NpsComment(BaseModel):
    answered_at: datetime = Field(description="Sydney time")
    score: int
    category: Category
    comment: str | None
    reply: str | None


class NpsCommentsResponse(BaseModel):
    rows: list[NpsComment]
    total_rows: int
    status: DataStatus
