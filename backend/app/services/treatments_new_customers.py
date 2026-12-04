"""Treatments page "First treatments of new customers" (customers with email/phone only).

Aggregates only, no customer details. Definition: docs/metrics.md.
"""

from app.cache import cached
from app.clients import bigquery as bq
from app.schemas.treatments import NewCustomerTreatment, NewCustomerTreatmentsResponse
from app.services import metrics
from app.services.filters import SalesFilters, build_filter_sql, date_range_params
from app.services.freshness import SALES_TABLE
from app.services.periods import cache_ttl_for
from app.services.status import data_status

TOP_N = 10


def get_new_customer_treatments(filters: SalesFilters) -> NewCustomerTreatmentsResponse:
    def compute() -> list[dict]:
        filter_sql, params = build_filter_sql(filters)
        sql = bq.load_sql("treatments/new_customer_treatments.sql").format(
            table=bq.table(SALES_TABLE), filters=filter_sql
        )
        params += date_range_params(filters.start_date, filters.end_date)
        params.append(bq.scalar("top_n", "INT64", TOP_N))
        return bq.run_query(sql, params, label="treatments_new_customers")

    result = cached(("treatments_new_customers", filters), cache_ttl_for(filters.end_date), compute)
    total = result.value[0]["total_customers"] if result.value else 0
    return NewCustomerTreatmentsResponse(
        start_date=filters.start_date,
        end_date=filters.end_date,
        total_customers=total,
        rows=[
            NewCustomerTreatment(
                item_name=row["item_name"],
                customers=row["customers"],
                share=metrics.safe_divide(row["customers"], total),
            )
            for row in result.value
        ],
        status=data_status(result),
    )
