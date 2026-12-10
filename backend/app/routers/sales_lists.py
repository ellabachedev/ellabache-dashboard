"""Endpoints every sales page has: the table, the "Sales by ..." breakdowns and sales per month.

`add_sales_list_routes(router, section)` adds /items, /breakdown and /monthly to a page's router, so
Products and Treatments pages share one implementation. URLs and parameters only.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.routers.dependencies import get_sales_filters
from app.schemas.sales import (
    BreakdownDimension,
    BreakdownResponse,
    ItemSortField,
    ItemsTableResponse,
    SalesMonthlyResponse,
    SortDirection,
)
from app.services.filters import SalesFilters
from app.services.sales_breakdown import MAX_TOP_N, get_breakdown
from app.services.sales_monthly import get_sales_monthly
from app.services.sales_sections import SalesSection
from app.services.sales_table import MAX_PAGE_SIZE, MAX_SEARCH_LENGTH, get_items_table

Filters = Annotated[SalesFilters, Depends(get_sales_filters)]


def add_sales_list_routes(router: APIRouter, section: SalesSection) -> None:
    @router.get("/items", response_model=ItemsTableResponse)
    def items(
        filters: Filters,
        limit: Annotated[int, Query(ge=1, le=MAX_PAGE_SIZE)] = 100,
        offset: Annotated[int, Query(ge=0)] = 0,
        sort_by: ItemSortField = "revenue",
        sort_dir: SortDirection = "desc",
        search: Annotated[str, Query(max_length=MAX_SEARCH_LENGTH)] = "",
    ) -> ItemsTableResponse:
        """Performance table: one row per item name; sortable, searchable, paged."""
        return get_items_table(filters, limit, offset, sort_by, sort_dir, search, section)

    @router.get("/breakdown", response_model=BreakdownResponse)
    def breakdown(
        filters: Filters,
        by: BreakdownDimension,
        top_n: Annotated[int, Query(ge=1, le=MAX_TOP_N)] = 10,
    ) -> BreakdownResponse:
        """Revenue by category, state, salon or item: top N plus 'Others'."""
        return get_breakdown(filters, by, top_n, section)

    @router.get("/monthly", response_model=SalesMonthlyResponse)
    def monthly(filters: Filters) -> SalesMonthlyResponse:
        """Sales per month: the last 13 months up to end_date, vs the same months last year."""
        return get_sales_monthly(filters, section)
