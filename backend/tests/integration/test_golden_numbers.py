"""Real BigQuery checks against independently verified numbers (docs/metrics.md).

Run with:  RUN_INTEGRATION=1 uv run pytest -m integration
Uses your gcloud Application Default Credentials. Each run scans about 4–5 GB.

Uses a CLOSED month (October 2026) so late-arriving salon data can't move the numbers.
(The original 1–24 Nov checks drifted once 24 Nov salon sales arrived.) Small refunds or late
syncs can still nudge values, so they are checked within 0.5%.
"""

import os
from datetime import date

import pytest

from app.services.ecommerce_ad_spend import get_ad_spend
from app.services.filters import EcommerceFilters, NpsFilters, SalesFilters, TrendsFilters
from app.services.gifts import get_gifts
from app.services.lifetime_active import get_lifetime_active
from app.services.lifetime_all import get_lifetime_all
from app.services.nps import get_nps_overview
from app.services.products_gift_cards import get_gift_cards
from app.services.sales_channel_split import get_channel_split
from app.services.sales_kpis import get_products_kpis
from app.services.sales_table import get_items_table
from app.services.salons_monthly import get_salons_monthly
from app.services.salons_summary import get_salons_summary
from app.services.treatments_add_on import get_add_on_rate
from app.services.treatments_new_customers import get_new_customer_treatments
from app.services.trends import get_trends

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(os.getenv("RUN_INTEGRATION") != "1", reason="set RUN_INTEGRATION=1"),
]

# Values verified with direct BigQuery queries on 25 Nov 2026 (see docs/metrics.md).
OCT_2026 = SalesFilters(start_date=date(2026, 10, 1), end_date=date(2026, 10, 31))
SALONS_ONLY = OCT_2026.model_copy(update={"data_source": ("Shortcuts Enterprise", "Shortcuts POS")})


def test_total_section_october():
    total = get_products_kpis(OCT_2026, align_to_complete_data=False).total
    assert total.revenue.value == pytest.approx(2982098.37, rel=0.005)
    assert total.transactions.value == pytest.approx(29606, rel=0.005)
    assert total.customers.value == pytest.approx(23562, rel=0.005)


def test_products_section_salons_october():
    products = get_products_kpis(SALONS_ONLY, align_to_complete_data=False).products
    assert products.revenue.value == pytest.approx(779211.67, rel=0.005)
    assert products.transactions.value == pytest.approx(6576, rel=0.005)


def test_items_table_october():
    rows = {row.item_name: row for row in get_items_table(OCT_2026, limit=5).rows}
    assert rows["Gift Certificate"].revenue == pytest.approx(91297.48, rel=0.005)
    assert rows["Rejuvenating Skin Collection Xmas 2026"].revenue == pytest.approx(
        52205.01, rel=0.005
    )


def test_shopify_gift_cards_october():
    assert get_gift_cards(OCT_2026).total_revenue == pytest.approx(50900.0, rel=0.005)


# Verified with direct BigQuery queries on 4 Dec 2026 (docs/metrics.md).
def test_product_sales_by_channel_october():
    split = get_channel_split(OCT_2026, "products")
    assert split.salons.revenue.value == pytest.approx(779211.67, rel=0.005)
    assert split.online.revenue.value == pytest.approx(313519.82, rel=0.005)
    assert split.online.orders.value == pytest.approx(1823, rel=0.005)
    assert split.salons.revenue.previous == pytest.approx(894166.03, rel=0.005)


def test_treatment_product_add_on_rate_october():
    result = get_add_on_rate(OCT_2026)
    assert result.visits.value == pytest.approx(23921, rel=0.005)
    assert result.visits_with_product.value == pytest.approx(3002, rel=0.005)
    assert result.visits.previous == pytest.approx(26295, rel=0.005)
    facials = next(c for c in result.categories if c.label == "Facial Treatment")
    assert facials.rate == pytest.approx(590 / 1872, rel=0.01)


def test_new_customer_first_treatments_october():
    result = get_new_customer_treatments(OCT_2026)
    assert result.total_customers == pytest.approx(1444, rel=0.01)
    assert result.rows[0].item_name == "Spray Tan"
    assert result.rows[0].customers == pytest.approx(126, rel=0.02)


def test_salons_summary_matches_salons_data_yoy_october():
    # Same as the "* * All Salons" row of retool_reporting.salons_data_yoy (checked 4 Dec 2026)
    total = get_salons_summary(OCT_2026).total
    assert total.customers.value == pytest.approx(22925, rel=0.005)
    assert total.returning_customers.value == pytest.approx(20314, rel=0.005)
    assert total.new_customers.value == pytest.approx(2611, rel=0.01)
    assert total.customers.previous == pytest.approx(25441, rel=0.005)


def test_salons_monthly_october():
    # Same as Looker's "All Salons" / "All Active Salons" charts, Oct 2026 (checked 4 Dec 2026)
    october = get_salons_monthly(OCT_2026).months[-1]
    assert october.month == date(2026, 10, 1)
    assert october.all.customers.value == pytest.approx(22925, rel=0.005)
    assert october.all.customers.previous == pytest.approx(25441, rel=0.005)
    assert october.active.customers.value == pytest.approx(22323, rel=0.005)
    assert october.inactive.customers.value == pytest.approx(606, rel=0.02)


def test_trends_match_salons_page_and_old_online_figures():
    # Rebuilt Trends (8 Dec 2026): salons = both Shortcuts systems, so they match the Salons page
    # (Oct 2026 22,925 vs 25,441 last year); online is unchanged from the old upstream table.
    october = TrendsFilters(start_date=date(2026, 10, 1), end_date=date(2026, 10, 31))
    channels = {c.channel: c.months[0] for c in get_trends(october).channels}
    assert channels["salons"].customers.value == pytest.approx(22925, rel=0.005)
    assert channels["salons"].customers.previous == pytest.approx(25441, rel=0.005)
    assert channels["online"].customers.value == pytest.approx(1764, rel=0.005)
    assert channels["online"].new_customers.value == pytest.approx(528, rel=0.01)
    # Data source filter (9 Dec 2026): Shortcuts Enterprise alone = the old table's "Shortcuts ERP"
    enterprise = october.model_copy(update={"data_source": ("Shortcuts Enterprise",)})
    salons = next(c for c in get_trends(enterprise).channels if c.channel == "salons")
    assert salons.months[0].customers.value == pytest.approx(19865, rel=0.005)


def test_gift_products_match_looker_counts():
    # 8 Nov - 7 Dec 2026 (Sydney days). Same gift orders and units as the old Looker page's
    # source view on Sydney days (checked 8 Dec 2026); sales counted once per order ($312,861),
    # where Looker added the order value once per gift line ($983K).
    result = get_gifts(SalesFilters(start_date=date(2026, 11, 8), end_date=date(2026, 12, 7)))
    k = result.kpis
    assert k.gift_orders.value == pytest.approx(1215, rel=0.01)
    assert k.gift_sales.value == pytest.approx(312861.25, rel=0.01)
    assert k.units_bonus_mini.value == pytest.approx(2335, rel=0.01)
    assert k.units_gwp.value == pytest.approx(1177, rel=0.01)


def test_gift_cards_sold_by_channel_october():
    split = get_channel_split(OCT_2026, "gift_cards")
    assert split.salons.revenue.value == pytest.approx(102699.0, rel=0.005)
    assert split.online.revenue.value == pytest.approx(50900.0, rel=0.005)
    assert split.salons.revenue.previous == pytest.approx(122113.0, rel=0.005)


def test_lifetime_all_customers():
    # sv_customer, 9 Dec 2026: 682,583 buyers, $489.85 average, 6.54 orders, APV $74.88, 42.3% once.
    # Grows a little each day, so loose bounds.
    summary = get_lifetime_all().summary
    assert 680_000 <= summary.customers <= 720_000
    assert summary.avg_value == pytest.approx(489.85, rel=0.03)
    assert summary.orders_per_customer == pytest.approx(6.54, rel=0.03)
    assert summary.avg_order_value == pytest.approx(74.88, rel=0.03)


def test_lifetime_active_november():
    # Customers who bought 1-30 Nov 2026 (checked 9 Dec 2026): 24,779; value to 30 Nov $2,864.37
    response = get_lifetime_active(
        SalesFilters(start_date=date(2026, 11, 1), end_date=date(2026, 11, 30))
    )
    assert response.kpis.customers.value == pytest.approx(24779, abs=50)
    assert response.kpis.avg_value.value == pytest.approx(2864.37, rel=0.01)
    assert response.kpis.customers.previous == pytest.approx(27275, abs=50)


def test_nps_matches_looker_months():
    # Looker "NPS Over Time", checked 9 Dec 2026: Oct 2026 79 (28 answers), Nov 2026 55 (20),
    # Jun 2025 63 (32), Mar 2024 73 (98)
    months = {
        m.month: m
        for m in get_nps_overview(
            NpsFilters(start_date=date(2024, 1, 1), end_date=date(2026, 11, 30))
        ).months
    }
    assert (months[date(2026, 10, 1)].nps, months[date(2026, 10, 1)].responses) == (79, 28)
    assert (months[date(2026, 11, 1)].nps, months[date(2026, 11, 1)].responses) == (55, 20)
    assert months[date(2025, 6, 1)].nps == 63
    assert (months[date(2024, 3, 1)].nps, months[date(2024, 3, 1)].responses) == (73, 98)


def test_ad_spend_matches_looker_channel_costs():
    # Looker "Channel Costs" (Ecommerce Channels), checked 9 Dec 2026, to the cent:
    # Feb 2026 Google $11,154.71 / Meta $13,933.65; Nov 2025 Google $29,734.35 / Meta $31,428.83
    feb = get_ad_spend(EcommerceFilters(start_date=date(2026, 2, 1), end_date=date(2026, 2, 28)))
    assert feb.kpis.google.value == pytest.approx(11154.71, abs=0.01)
    assert feb.kpis.meta.value == pytest.approx(13933.65, abs=0.01)
    nov = get_ad_spend(EcommerceFilters(start_date=date(2026, 11, 1), end_date=date(2026, 11, 30)))
    assert nov.kpis.google.previous == pytest.approx(29734.35, abs=0.01)
    assert nov.kpis.meta.previous == pytest.approx(31428.83, abs=0.01)
