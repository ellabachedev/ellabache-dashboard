"""Response shapes for the Salons Year on Year page."""

from datetime import date

from pydantic import BaseModel, Field

from app.schemas.common import ComparisonPeriodInfo, DataStatus, KpiValue


class SalonCounts(BaseModel):
    customers: KpiValue = Field(description="Distinct customers, with the same dates last year")
    new_customers: KpiValue = Field(description="Customers − returning customers")
    returning_customers: KpiValue
    new_with_contact: KpiValue = Field(
        description="New customers with email or phone only (no-contact walk-ins left out)"
    )


class SalonRow(SalonCounts):
    salon: str
    active: str = Field(description="'Yes' / 'No' (is_salon_active)")


class SalonsSummaryResponse(BaseModel):
    period: ComparisonPeriodInfo
    total: SalonCounts = Field(description="All chosen salons together (each person counted once)")
    active: SalonCounts | None = Field(description="Active salons together (None if none chosen)")
    inactive: SalonCounts | None = Field(description="Inactive salons together")
    salons: list[SalonRow] = Field(description="One row per salon, most customers first")
    notes: list[str]
    status: DataStatus


class MonthCounts(BaseModel):
    customers: KpiValue = Field(description="value = this month, previous = same month last year")
    new_customers: KpiValue
    returning_customers: KpiValue


class SalonMonth(BaseModel):
    month: date = Field(description="First day of the month")
    to_date: bool = Field(
        description="True for the month in progress: compared with the same days last year"
    )
    all: MonthCounts = Field(description="All chosen salons together")
    active: MonthCounts = Field(description="Active salons")
    inactive: MonthCounts = Field(description="Inactive salons")


class SalonsMonthlyResponse(BaseModel):
    start_month: date
    end_month: date
    months: list[SalonMonth] = Field(description="The months of the chosen dates, oldest first")
    status: DataStatus
