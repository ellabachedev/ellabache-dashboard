"""Treatments page panels: Product add-on rate and First treatments of new customers."""

from fastapi.testclient import TestClient
from pytest import approx

from app.main import app

client = TestClient(app)
OCT = {"start_date": "2026-10-01", "end_date": "2026-10-31"}

# Shaped like BigQuery's answer (verified totals for Oct 2026 / Oct 2025, 4 Dec 2026).
ADD_ON_ROWS = [
    {"period": "current", "category_label": None, "visits": 23921, "visits_with_product": 3002},
    {"period": "previous", "category_label": None, "visits": 26295, "visits_with_product": 3298},
    {
        "period": "current",
        "category_label": "Facial Treatment",
        "visits": 1872,
        "visits_with_product": 590,
    },
    {
        "period": "current",
        "category_label": "WaxingFor Her",
        "visits": 6683,
        "visits_with_product": 684,
    },
    {
        "period": "current",
        "category_label": "(No category)",
        "visits": 15065,
        "visits_with_product": 1940,
    },
    {"period": "current", "category_label": "Miscellaneous", "visits": 1, "visits_with_product": 1},
    {
        "period": "previous",
        "category_label": "Facial Treatment",
        "visits": 2000,
        "visits_with_product": 600,
    },
]


def test_add_on_rate_overall_and_by_category(fake_bq):
    fake_bq.responses["treatments_add_on"] = ADD_ON_ROWS
    body = client.get("/api/treatments/add-on-rate", params=OCT).json()

    assert body["rate"]["value"] == approx(3002 / 23921)
    assert body["rate"]["previous"] == approx(3298 / 26295)
    assert body["visits"]["value"] == 23921
    labels = [c["label"] for c in body["categories"]]
    # Highest rate first, tiny categories left out, "(No category)" last, this period only
    assert labels == ["Facial Treatment", "WaxingFor Her", "(No category)"]
    assert body["categories"][0]["rate"] == approx(590 / 1872)


def test_add_on_product_check_ignores_the_treatment_category_filter(fake_bq):
    fake_bq.responses["treatments_add_on"] = []
    client.get(
        "/api/treatments/add-on-rate", params=OCT | {"treatment_category": "Facial Treatment"}
    )
    sql = fake_bq.calls_for("treatments_add_on")[0]["sql"]
    product_check, treatment_rows = sql.split("treatment_visits AS")
    assert "@treatment_category" not in product_check
    assert "@treatment_category" in treatment_rows
    assert "is_gift_card = 'Not Gift Card'" in product_check


def test_new_customer_treatments_shares(fake_bq):
    fake_bq.responses["treatments_new_customers"] = [
        {"item_name": "Spray Tan", "customers": 126, "total_customers": 1444},
        {"item_name": "Our Signature Experience Facial", "customers": 84, "total_customers": 1444},
    ]
    body = client.get("/api/treatments/new-customer-treatments", params=OCT).json()
    assert body["total_customers"] == 1444
    assert body["rows"][0]["share"] == approx(126 / 1444)
    sql = fake_bq.calls_for("treatments_new_customers")[0]["sql"]
    assert "customer_email_phone" in sql  # customers with email/phone only


def test_new_customer_treatments_empty(fake_bq):
    fake_bq.responses["treatments_new_customers"] = []
    body = client.get("/api/treatments/new-customer-treatments", params=OCT).json()
    assert body == body | {"total_customers": 0, "rows": []}


def test_add_on_keeps_busy_low_rate_categories(fake_bq):
    # 11 small high-rate categories + 1 big low-rate one: the big one must stay in the top 10
    small = [
        {
            "period": "current",
            "category_label": f"Small {i}",
            "visits": 100 + i,
            "visits_with_product": 60,
        }
        for i in range(11)
    ]
    big = {
        "period": "current",
        "category_label": "WaxingFor Her",
        "visits": 6683,
        "visits_with_product": 684,
    }
    fake_bq.responses["treatments_add_on"] = [*small, big]
    labels = [
        c["label"]
        for c in client.get("/api/treatments/add-on-rate", params=OCT).json()["categories"]
    ]
    assert "WaxingFor Her" in labels
    assert len(labels) == 10
    assert labels[-1] == "WaxingFor Her"  # lowest rate, so last
