"""NPS page: what people wrote, newest first (score, group, comment, our reply).

No names or emails: the page shows comments, not who wrote them (aggregate-first rule).
"""

from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.nps import NpsComment, NpsCommentsResponse
from app.services.filters import NpsFilters
from app.services.nps import NPS_TABLE
from app.services.periods import cache_ttl_for
from app.services.status import data_status

MAX_LIMIT = 50


def get_nps_comments(
    filters: NpsFilters, category: str, search: str, limit: int, offset: int
) -> NpsCommentsResponse:
    limit = max(1, min(limit, MAX_LIMIT))
    key = ("nps_comments", filters, category, search, limit, offset)
    result = cached(
        key,
        cache_ttl_for(filters.end_date),
        lambda: _query(filters, category, search, limit, offset),
    )
    rows = result.value
    return NpsCommentsResponse(
        rows=[NpsComment(**{k: r[k] for k in NpsComment.model_fields}) for r in rows],
        total_rows=rows[0]["total_rows"] if rows else 0,
        status=data_status(result),
    )


def _query(
    filters: NpsFilters, category: str, search: str, limit: int, offset: int
) -> list[dict[str, Any]]:
    sql = bq.load_sql("nps/comments.sql").format(table=bq.table(NPS_TABLE))
    params = [
        bq.scalar("start_date", "DATE", filters.start_date),
        bq.scalar("end_date", "DATE", filters.end_date),
        bq.scalar("category", "STRING", category),
        bq.scalar("search", "STRING", search),
        bq.scalar("limit", "INT64", limit),
        bq.scalar("offset", "INT64", offset),
    ]
    return bq.run_query(sql, params, label="nps_comments")
