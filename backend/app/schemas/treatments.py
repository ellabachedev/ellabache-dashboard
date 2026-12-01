"""Response shapes only used by the Customer Sales – Treatments page.

Shared shapes live in schemas/sales.py.
"""

from pydantic import BaseModel, Field

from app.schemas.common import ComparisonPeriodInfo, DataStatus
from app.schemas.sales import SalesKpis


class TreatmentsKpisResponse(BaseModel):
    period: ComparisonPeriodInfo
    total: SalesKpis = Field(description="National > Total: real sales, no account/shipping")
    treatments: SalesKpis = Field(
        description="National > Treatments: Service rows that are revenue (no $0 booking forms)"
    )
    notes: list[str]
    status: DataStatus
