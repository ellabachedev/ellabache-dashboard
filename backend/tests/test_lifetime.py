"""Lifetime value page: all customers (Single View) and customers active in the dates."""

from datetime import date

from fastapi.testclient import TestClient
from pytest import approx

from app.main import app
from app.services.filters import SalesFilters
from app.services.lifetime_active import get_lifetime_active
from app.services.lifetime_all import get_lifetime_all

# Real totals from sv_customer, checked in BigQuery 9 Dec 2026
ALL_ROWS = [
    {
        "kind": "summary",
        "key": "all",
        "customers": 682583,
        "total_value": 334360894.1,
        "total_orders": 4465601,
        "median_value": 130.91,
        "lifespan_years": 1.556,
        "one_order_customers": 288510,
    },
    {"kind": "band", "key": "0", "customers": 279003, "total_value": 12452819.9, "total_orders": 1},
    {"kind": "band", "key": "6", "customers": 9865, "total_value": 95039782.1, "total_orders": 1},
    {
        "kind": "group",
        "key": "salons",
        "customers": 563591,
        "total_value": 268806212.2,
        "total_orders": 3841500,
        "lifespan_years": 1.7,
    },
    {
        "kind": "group",
        "key": "both",
        "customers": 18460,
        "total_value": 47220188.6,
        "total_orders": 431263,
        "lifespan_years": 4.1,
    },
    {"kind": "group", "key": "none", "customers": 44333, "total_value": 0.0, "total_orders": 1},
]


def test_all_customers_summary_bands_and_groups(fake_bq):
    fake_bq.responses["lifetime_all"] = ALL_ROWS
    response = get_lifetime_all()

    assert response.summary.customers == 682583
    assert response.summary.avg_value == approx(489.85, abs=0.01)
    assert response.summary.avg_order_value == approx(74.87, abs=0.01)
    assert response.summary.one_order_share == approx(0.4227, abs=0.0001)
    assert [b.label for b in response.bands][0] == "Under $100"
    assert len(response.bands) == 7
    assert response.bands[0].customer_share == approx(279003 / 682583)
    assert response.bands[1].customers == 0  # missing band -> zero, not an error
    assert [g.group for g in response.groups] == ["salons", "shopify", "both"]
    assert response.groups[2].avg_value == approx(2557.97, abs=0.01)
    assert response.groups[1].customers == 0
    assert response.zero_spend_customers == 44333
    # Shares of everyone who bought; with the $0-spend slice the page's donut adds to 100%
    assert response.zero_spend_share == approx(44333 / 682583)
    assert response.groups[0].customer_share == approx(563591 / 682583)
    assert "today" in fake_bq.calls_for("lifetime_all")[0]["params"]


# Real November 2026 figures, checked in BigQuery 9 Dec 2026
ACTIVE_ROWS = [
    {
        "period": "current",
        "customers": 24779,
        "period_sales": 3145115.22,
        "period_orders": 36008,
        "avg_value": 2864.37,
        "median_value": 1155.44,
        "orders_per_customer": 34.63,
        "lifespan_years": 5.01,
        "one_order_customers": 2026,
    },
    {
        "period": "previous",
        "customers": 27275,
        "period_sales": 3482350.12,
        "period_orders": 38912,
        "avg_value": 2455.53,
        "median_value": 989.07,
        "orders_per_customer": 30.13,
        "lifespan_years": 4.40,
        "one_order_customers": 2699,
    },
]


def test_active_customers_vs_last_year(fake_bq):
    fake_bq.responses["lifetime_active"] = ACTIVE_ROWS
    response = get_lifetime_active(
        SalesFilters(start_date=date(2026, 11, 1), end_date=date(2026, 11, 30))
    )

    kpis = response.kpis
    assert kpis.customers.value == 24779
    assert kpis.customers.change == approx(24779 / 27275 - 1)
    assert kpis.avg_order_value.value == approx(87.35, abs=0.01)
    assert kpis.one_order_share.previous == approx(2699 / 27275)
    assert response.notes


def test_active_uses_only_salon_state_and_source_filters(fake_bq):
    fake_bq.responses["lifetime_active"] = []
    filters = SalesFilters(
        start_date=date(2026, 11, 1),
        end_date=date(2026, 11, 30),
        state=("NSW",),
        product_category=("Serums",),
    )
    response = get_lifetime_active(filters)

    call = fake_bq.calls_for("lifetime_active")[0]
    assert list(call["params"]["state"]) == ["NSW"]
    assert "product_category" not in call["params"]
    assert response.kpis.customers.value is None


def test_endpoints(fake_bq):
    fake_bq.responses["lifetime_all"] = ALL_ROWS
    fake_bq.responses["lifetime_active"] = ACTIVE_ROWS
    client = TestClient(app)
    assert client.get("/api/lifetime/all").status_code == 200
    ok = client.get("/api/lifetime/active?start_date=2026-11-01&end_date=2026-11-30&salon=X")
    assert ok.status_code == 200
    backwards = client.get("/api/lifetime/active?start_date=2026-11-30&end_date=2026-11-01")
    assert backwards.status_code == 422
