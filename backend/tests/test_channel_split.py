"""Products page channel panels (Product sales by channel, Gift cards sold): salons vs Shopify
(online), totals and year-on-year change."""

from fastapi.testclient import TestClient
from pytest import approx

from app.main import app

client = TestClient(app)
OCT = {"start_date": "2026-10-01", "end_date": "2026-10-31"}

# Verified in BigQuery (4 Dec 2026): Oct 2026 vs Oct 2025, gift cards sold per channel.
ROWS = [
    {"period": "current", "channel": "online", "revenue": 50900.0, "orders": 350},
    {"period": "current", "channel": "salons", "revenue": 102699.0, "orders": 761},
    {"period": "previous", "channel": "online", "revenue": 54250.0, "orders": 387},
    {"period": "previous", "channel": "salons", "revenue": 122113.0, "orders": 907},
]


def test_gift_cards_sold_by_channel_with_last_year(fake_bq):
    fake_bq.responses["gift_cards_channel_split"] = ROWS
    body = client.get("/api/products/gift-cards-sold", params=OCT).json()

    assert body["online"]["revenue"]["value"] == 50900.0
    assert body["salons"]["orders"]["previous"] == 907
    # Total = salons + online
    assert body["total"]["revenue"]["value"] == approx(153599.0)
    assert body["total"]["orders"]["value"] == 1111
    assert body["online"]["revenue"]["change"] == approx(50900 / 54250 - 1)
    assert body["period"]["previous_start_date"] == "2025-10-01"


def test_missing_channel_counts_as_zero(fake_bq):
    fake_bq.responses["gift_cards_channel_split"] = ROWS[:1]
    body = client.get("/api/products/gift-cards-sold", params=OCT).json()
    assert body["salons"]["revenue"]["value"] == 0
    assert body["salons"]["revenue"]["change"] is None  # no last-year value to compare


def test_sql_counts_sold_cards_only_and_is_date_filtered(fake_bq):
    fake_bq.responses["gift_cards_channel_split"] = []
    client.get("/api/products/gift-cards-sold", params=OCT)
    call = fake_bq.calls_for("gift_cards_channel_split")[0]
    assert "is_gift_card = 'Is Gift Card'" in call["sql"]
    assert "item_type = 'Product'" in call["sql"]
    assert call["params"]["current_start"].isoformat() == "2026-10-01"


def test_product_sales_split_uses_product_rows(fake_bq):
    fake_bq.responses["products_channel_split"] = [
        {"period": "current", "channel": "salons", "revenue": 779211.67, "orders": 6578},
        {"period": "current", "channel": "online", "revenue": 313519.82, "orders": 1823},
    ]
    body = client.get("/api/products/channel-split", params=OCT).json()
    assert body["total"]["orders"]["value"] == 8401  # = "Orders with products", Oct 2026
    sql = fake_bq.calls_for("products_channel_split")[0]["sql"]
    assert "item_type = 'Product'" in sql
    assert "is_gift_card" not in sql
