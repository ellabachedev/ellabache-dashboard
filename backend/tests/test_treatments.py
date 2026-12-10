"""Customer Sales – Treatments page: KPI section, scope and the shared list endpoints."""

from datetime import date

from fastapi.testclient import TestClient

from app.main import app
from app.services.filters import SalesFilters
from app.services.sales_kpis import get_treatments_kpis

NOV_2026 = SalesFilters(start_date=date(2026, 11, 1), end_date=date(2026, 11, 23))
TREATMENT_SCOPE = "item_type = 'Service' AND is_revenue = 1"

# Treatments values verified in BigQuery 27 Nov 2026 for 1–23 Nov 2026
# (Looker: $1.37M, 16,941 bookings, 15K customers). Total values are placeholders.
TREATMENT_ROWS = [
    {
        "period": "current",
        "total_revenue": 2200000.0,
        "total_transactions": 21000,
        "total_customers": 18000,
        "total_returning_customers": 16000,
        "total_new_customer_revenue": 230000.0,
        "total_returning_customer_revenue": 1970000.0,
        "treatments_revenue": 1368621.46,
        "treatments_transactions": 16937,
        "treatments_customers": 14984,
        "treatments_returning_customers": 13977,
        "treatments_new_customer_revenue": 95472.54,
        "treatments_returning_customer_revenue": 1273148.92,
    },
    {
        "period": "previous",
        "total_revenue": 2500000.0,
        "total_transactions": 24000,
        "total_customers": 20500,
        "total_returning_customers": 18000,
        "total_new_customer_revenue": 300000.0,
        "total_returning_customer_revenue": 2200000.0,
        "treatments_revenue": 1486106.86,
        "treatments_transactions": 19000,
        "treatments_customers": 16500,
        "treatments_returning_customers": 15200,
        "treatments_new_customer_revenue": 120000.0,
        "treatments_returning_customer_revenue": 1366106.86,
    },
]


def test_treatments_section_uses_service_scope_and_own_columns(fake_bq):
    fake_bq.responses["treatments_kpis"] = TREATMENT_ROWS
    response = get_treatments_kpis(NOV_2026, align_to_complete_data=False)

    sql = fake_bq.calls_for("treatments_kpis")[0]["sql"]
    assert TREATMENT_SCOPE in sql
    assert "AS treatments_revenue" in sql
    treatments = response.treatments
    assert treatments.revenue.value == 1368621.46
    assert treatments.transactions.value == 16937
    # New customers = customers − returning (same rule as Looker)
    assert treatments.new_customers.value == 14984 - 13977
    assert round(treatments.aov.value, 2) == round(1368621.46 / 16937, 2)
    assert round(treatments.revenue.change, 3) == round(1368621.46 / 1486106.86 - 1, 3)


def test_treatments_share_of_total_sales(fake_bq):
    fake_bq.responses["treatments_kpis"] = TREATMENT_ROWS
    share = get_treatments_kpis(NOV_2026, align_to_complete_data=False).share_of_total
    # Treatment sales ÷ Total sales, this period and the same dates last year
    assert share.value == 1368621.46 / 2200000.0
    assert share.previous == 1486106.86 / 2500000.0


def test_treatments_endpoints_use_treatment_scope(fake_bq):
    fake_bq.responses["treatments_kpis"] = TREATMENT_ROWS
    fake_bq.responses["treatments_items_table"] = [
        {
            "item_name": "Signature Facial",
            "revenue": 50000.0,
            "orders": 400,
            "quantity": 410,
            "total_rows": 1,
        }
    ]
    fake_bq.responses["treatments_breakdown_all"] = [
        {
            "dimension": "salon",
            "label": "Pacific Fair",
            "revenue": 60000.0,
            "grand_total": 1368621.46,
            "group_count": 50,
            "is_unknown": False,
        }
    ]
    client = TestClient(app)
    params = {"start_date": "2026-11-01", "end_date": "2026-11-23"}

    kpis = client.get("/api/treatments/kpis", params=params | {"align_to_complete_data": "false"})
    assert kpis.status_code == 200
    assert set(kpis.json()) >= {"total", "treatments", "period"}

    items = client.get("/api/treatments/items", params=params)
    assert items.status_code == 200
    assert items.json()["rows"][0]["item_name"] == "Signature Facial"
    assert TREATMENT_SCOPE in fake_bq.calls_for("treatments_items_table")[0]["sql"]

    breakdown = client.get("/api/treatments/breakdown", params=params | {"by": "salon"})
    assert breakdown.status_code == 200
    assert breakdown.json()["bars"][-1]["label"] == "Others"
    assert TREATMENT_SCOPE in fake_bq.calls_for("treatments_breakdown_all")[0]["sql"]


def test_products_page_keeps_product_scope(fake_bq):
    fake_bq.responses["products_items_table"] = []
    TestClient(app).get(
        "/api/products/items", params={"start_date": "2026-11-01", "end_date": "2026-11-23"}
    )
    sql = fake_bq.calls_for("products_items_table")[0]["sql"]
    assert "item_type = 'Product'" in sql
    assert "Service" not in sql
