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

from app.services.filters import SalesFilters
from app.services.gifts import get_gifts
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
    channels = {
        c.channel: c.months[0] for c in get_trends(date(2026, 10, 1), date(2026, 10, 1)).channels
    }
    assert channels["salons"].customers.value == pytest.approx(22925, rel=0.005)
    assert channels["salons"].customers.previous == pytest.approx(25441, rel=0.005)
    assert channels["online"].customers.value == pytest.approx(1764, rel=0.005)
    assert channels["online"].new_customers.value == pytest.approx(528, rel=0.01)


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
