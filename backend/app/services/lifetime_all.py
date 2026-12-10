"""Lifetime value page, all customers: every customer who ever bought, each counted once.

Source: retool_reporting.sv_customer (Single View, ~1.3M rows, ~50 MB per query). Its
total_order_value is the customer's sales rows added up (all channels, all time). Not affected by
the page dates or filters. Rules: queries/lifetime/all_customers.sql and docs/metrics.md.
"""

from typing import Any

from app.cache import cached
from app.clients import bigquery as bq
from app.config import get_settings
from app.schemas.lifetime import AllCustomersSummary, BuyerGroup, LifetimeAllResponse, SpendBand
from app.services.periods import today_in_business_timezone
from app.services.status import data_status

CUSTOMER_TABLE = "retool_reporting.sv_customer"
BAND_LABELS = (
    "Under $100",
    "$100–249",
    "$250–499",
    "$500–999",
    "$1,000–2,499",
    "$2,500–4,999",
    "$5,000+",
)
GROUPS = ("salons", "shopify", "both")


def get_lifetime_all() -> LifetimeAllResponse:
    today = today_in_business_timezone()
    result = cached(
        ("lifetime_all", today),
        get_settings().cache_ttl_closed_seconds,
        lambda: _query(today),
    )
    return LifetimeAllResponse(as_of=today, **shape(result.value), status=data_status(result))


def shape(rows: list[dict[str, Any]]) -> dict[str, Any]:
    """Turn the query rows into the summary, spend bands and buyer groups."""
    summary = next(r for r in rows if r["kind"] == "summary")
    customers = summary["customers"] or 0
    total_value = summary["total_value"] or 0.0
    total_orders = summary["total_orders"] or 0

    bands_by_key = {int(r["key"]): r for r in rows if r["kind"] == "band"}
    bands = []
    for index, label in enumerate(BAND_LABELS):
        band = bands_by_key.get(index, {})
        bands.append(
            SpendBand(
                label=label,
                customers=band.get("customers") or 0,
                customer_share=_ratio(band.get("customers"), customers),
                sales_share=_ratio(band.get("total_value"), total_value),
            )
        )

    groups_by_key = {r["key"]: r for r in rows if r["kind"] == "group"}
    # Orders but $0 spend (free items only, ~6% of buyers): in no group, shown as its own slice
    zero_spend = groups_by_key.get("none", {}).get("customers") or 0
    groups = [
        BuyerGroup(
            group=name,
            customers=groups_by_key.get(name, {}).get("customers") or 0,
            customer_share=_ratio(groups_by_key.get(name, {}).get("customers"), customers),
            avg_value=_ratio(
                groups_by_key.get(name, {}).get("total_value"),
                groups_by_key.get(name, {}).get("customers"),
            ),
            orders_per_customer=_ratio(
                groups_by_key.get(name, {}).get("total_orders"),
                groups_by_key.get(name, {}).get("customers"),
            ),
            lifespan_years=groups_by_key.get(name, {}).get("lifespan_years") or 0.0,
        )
        for name in GROUPS
    ]

    return {
        "summary": AllCustomersSummary(
            customers=customers,
            avg_value=_ratio(total_value, customers),
            median_value=summary["median_value"] or 0.0,
            orders_per_customer=_ratio(total_orders, customers),
            avg_order_value=_ratio(total_value, total_orders),
            lifespan_years=summary["lifespan_years"] or 0.0,
            one_order_share=_ratio(summary["one_order_customers"], customers),
        ),
        "bands": bands,
        "groups": groups,
        "zero_spend_customers": zero_spend,
        "zero_spend_share": _ratio(zero_spend, customers),
    }


def _ratio(part: float | None, whole: float | None) -> float:
    return (part or 0) / whole if whole else 0.0


def _query(today) -> list[dict[str, Any]]:
    sql = bq.load_sql("lifetime/all_customers.sql").format(table=bq.table(CUSTOMER_TABLE))
    return bq.run_query(sql, [bq.scalar("today", "DATE", today)], label="lifetime_all")
