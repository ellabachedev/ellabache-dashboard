"""Ecommerce page: what the ad spend brought back (ad efficiency), from three page sections.

Each section is cached, so this adds no new calls to Shopify, GA4 or BigQuery. A section that is
down is skipped; the numbers that need it show as missing.

Ad efficiency (definitions, docs/metrics.md):
- Sales per $1 of ads = Shopify total sales ÷ (Google + Meta spend). Includes sales that did not
  come from ads, so it is a trend measure, not a return on ads.
- Ad spend per order = (Google + Meta spend) ÷ Shopify orders.
- Google / Meta return = GA4 Paid Search / Paid Social revenue ÷ that platform's spend. GA4 misses
  some sales, so this is a floor.
"""

from collections.abc import Callable

from app.clients.bigquery import DataSourceError
from app.schemas.ecommerce import (
    AdEfficiency,
    EcommerceAdEfficiencyResponse,
    EcommerceAdSpendResponse,
    EcommerceChannelsResponse,
    EcommerceStoreResponse,
)
from app.services import metrics
from app.services.ecommerce_ad_spend import get_ad_spend
from app.services.ecommerce_channels import get_channels
from app.services.ecommerce_store import get_store
from app.services.filters import EcommerceFilters


def _try[T](get: Callable[[EcommerceFilters], T], filters: EcommerceFilters) -> T | None:
    try:
        return get(filters)
    except DataSourceError:
        return None


def get_ad_efficiency(filters: EcommerceFilters) -> EcommerceAdEfficiencyResponse:
    store = _try(get_store, filters)
    channels = _try(get_channels, filters)
    ads = _try(get_ad_spend, filters)
    answered = [x for x in (store, channels, ads) if x is not None]
    if not answered:
        raise DataSourceError("Ad results are not available right now. Please try again.")
    return EcommerceAdEfficiencyResponse(
        period=answered[0].period,
        efficiency=build_efficiency(store, channels, ads),
        notes=[]
        if channels
        else ["Google Analytics did not answer, so Google / Meta return is missing."],
    )


def _channel(channels: EcommerceChannelsResponse | None, name: str) -> tuple[float, float] | None:
    row = next((r for r in channels.rows if r.channel == name), None) if channels else None
    return (row.revenue, row.revenue_last_year) if row else None


def build_efficiency(
    store: EcommerceStoreResponse | None,
    channels: EcommerceChannelsResponse | None,
    ads: EcommerceAdSpendResponse | None,
) -> AdEfficiency | None:
    if store is None or ads is None:
        return None
    sales, orders, spend = store.kpis.total_sales, store.kpis.orders, ads.kpis.total

    def ratio(top: tuple[float | None, float | None], bottom: tuple[float | None, float | None]):
        return metrics.kpi(
            metrics.safe_divide(top[0], bottom[0]), metrics.safe_divide(top[1], bottom[1])
        )

    def platform(channel: str, cost) -> object:
        revenue = _channel(channels, channel) or (None, None)
        return ratio(revenue, (cost.value, cost.previous))

    return AdEfficiency(
        sales_per_ad_dollar=ratio((sales.value, sales.previous), (spend.value, spend.previous)),
        ad_cost_per_order=ratio((spend.value, spend.previous), (orders.value, orders.previous)),
        google_return=platform("Paid Search", ads.kpis.google),
        meta_return=platform("Paid Social", ads.kpis.meta),
    )
