"""Response shapes only used by the Customer Sales – Products page.

Shared shapes live in schemas/sales.py.
"""

from datetime import date

from pydantic import BaseModel, Field

from app.schemas.common import ComparisonPeriodInfo, DataStatus
from app.schemas.sales import SalesKpis


class ProductsKpisResponse(BaseModel):
    period: ComparisonPeriodInfo
    total: SalesKpis = Field(description="National > Total: real sales, no account/shipping")
    products: SalesKpis = Field(description="National > Products: all Product rows")
    notes: list[str]
    status: DataStatus


class GiftCardRow(BaseModel):
    item_name: str | None
    orders: int
    quantity: int
    revenue: float


class GiftCardsResponse(BaseModel):
    start_date: date
    end_date: date
    rows: list[GiftCardRow] = Field(
        description="One row per gift card value, highest revenue first"
    )
    total_orders: int = Field(
        description="Sum of per-row orders (an order with two values counts twice)"
    )
    total_quantity: int
    total_revenue: float
    status: DataStatus
