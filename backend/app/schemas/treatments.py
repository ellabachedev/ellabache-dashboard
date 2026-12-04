"""Response shapes only used by the Customer Sales – Treatments page.

Shared shapes live in schemas/sales.py.
"""

from datetime import date

from pydantic import BaseModel, Field

from app.schemas.common import ComparisonPeriodInfo, DataStatus, KpiValue
from app.schemas.sales import SalesKpis


class TreatmentsKpisResponse(BaseModel):
    period: ComparisonPeriodInfo
    total: SalesKpis = Field(description="National > Total: real sales, no account/shipping")
    treatments: SalesKpis = Field(
        description="National > Treatments: Service rows that are revenue (no $0 booking forms)"
    )
    share_of_total: KpiValue = Field(
        description="Treatment sales ÷ Total sales (0.66 = 66%), with the same dates last year"
    )
    notes: list[str]
    status: DataStatus


class AddOnCategory(BaseModel):
    label: str = Field(description="Treatment category ('(No category)' for blank ones)")
    visits: int = Field(description="Treatment visits with a treatment of this category")
    visits_with_product: int
    rate: float = Field(description="visits_with_product ÷ visits (0.31 = 31%)")


class AddOnRateResponse(BaseModel):
    period: ComparisonPeriodInfo
    rate: KpiValue = Field(
        description="Product add-on rate: treatment visits with a retail product ÷ treatment visits"
    )
    visits: KpiValue = Field(description="Treatment visits")
    visits_with_product: KpiValue
    categories: list[AddOnCategory] = Field(
        description=(
            "This period, categories with at least min_visits visits, highest rate first; "
            "'(No category)' last"
        )
    )
    min_visits: int = Field(description="Smaller categories are left out (too few visits)")
    status: DataStatus


class NewCustomerTreatment(BaseModel):
    item_name: str | None
    customers: int
    share: float | None = Field(description="customers ÷ total_customers (0.09 = 9%)")


class NewCustomerTreatmentsResponse(BaseModel):
    start_date: date
    end_date: date
    total_customers: int = Field(
        description="New customers with email/phone who had a treatment on their first visit"
    )
    rows: list[NewCustomerTreatment] = Field(
        description="Top treatments, most new customers first (one customer can count in several)"
    )
    status: DataStatus
