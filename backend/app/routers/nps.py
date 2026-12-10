"""NPS over time page endpoints. URLs and parameters only; logic lives in services."""

from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import ValidationError

from app.schemas.nps import CommentSort, NpsCommentsResponse, NpsOverviewResponse
from app.services.filters import NpsFilters
from app.services.nps import get_nps_overview
from app.services.nps_comments import get_nps_comments

router = APIRouter(prefix="/nps", tags=["nps"])


def _filters(start_date: date, end_date: date) -> NpsFilters:
    try:
        return NpsFilters(start_date=start_date, end_date=end_date)
    except ValidationError as err:
        messages = "; ".join(e["msg"].removeprefix("Value error, ") for e in err.errors())
        raise HTTPException(status_code=422, detail=messages) from err


@router.get("/overview", response_model=NpsOverviewResponse)
def nps_overview(start_date: date, end_date: date) -> NpsOverviewResponse:
    """NPS for the dates and per month, with promoters / passives / detractors, vs last year."""
    return get_nps_overview(_filters(start_date, end_date))


@router.get("/comments", response_model=NpsCommentsResponse)
def nps_comments(
    start_date: date,
    end_date: date,
    category: Literal["", "promoter", "passive", "detractor"] = "",
    search: Annotated[str, Query(max_length=100)] = "",
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
    offset: Annotated[int, Query(ge=0)] = 0,
    sort_by: CommentSort = "answered_at",
    sort_dir: Literal["asc", "desc"] = "desc",
) -> NpsCommentsResponse:
    """Answers in the dates (newest first by default); group, text search, sort. No names/emails."""
    return get_nps_comments(
        _filters(start_date, end_date), category, search.strip(), limit, offset, sort_by, sort_dir
    )
