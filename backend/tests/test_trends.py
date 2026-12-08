"""Trends page (rebuilt 8 Dec 2026 from the sales data): channels, year-on-year pairing, and the
month in progress compared with the same days last year."""

from datetime import date

from fastapi.testclient import TestClient
from pytest import approx

from app.main import app
from app.services.trends import get_trends


def _row(kind, month, channel, customers, new, new_contact=None):
    return {
        "kind": kind,
        "month": month,
        "channel": channel,
        "customers": customers,
        "new_customers": new,
        "new_with_contact": new if new_contact is None else new_contact,
    }


# Online Oct / Nov 2026 values verified in BigQuery 8 Dec 2026 (same as the old upstream table)
ROWS = [
    _row("month", date(2025, 10, 1), "online", 2000, 632),
    _row("month", date(2026, 10, 1), "online", 1764, 528),
    _row("month", date(2026, 10, 1), "salons", 22972, 3170, 2187),
    _row("month", date(2026, 10, 1), "all", 24656, 3553, 2570),
    _row("month", date(2026, 11, 1), "online", 2675, 763),  # month in progress (to 23 Nov)
    _row("month", date(2025, 11, 1), "online", 4000, 1300),  # full Nov 2025: must NOT be used
    _row("ly_to_date", date(2025, 11, 1), "online", 3000, 900),  # 1-23 Nov 2025
]


def test_channels_in_order_with_yoy_change(fake_bq):
    fake_bq.responses["trends_monthly"] = ROWS
    response = get_trends(date(2026, 10, 1), date(2026, 10, 1))

    assert [c.channel for c in response.channels] == ["all", "salons", "online"]
    october = response.channels[2].months[0]
    assert october.to_date is False
    assert october.customers.value == 1764
    assert october.new_customers.change == approx(528 / 632 - 1)
    assert october.returning_customers.value == 1764 - 528
    assert october.returning_customers.previous == 2000 - 632
    salons = response.channels[1].months[0]
    assert salons.new_with_contact.value == 2187


def test_month_in_progress_is_compared_with_the_same_days_last_year(fake_bq):
    # Test freshness: every source complete to 23 Nov 2026 (tests/conftest.py)
    fake_bq.responses["trends_monthly"] = ROWS
    response = get_trends(date(2026, 10, 1), date(2026, 11, 30))

    november = response.channels[2].months[1]
    assert november.to_date is True
    assert november.customers.previous == 3000  # 1-23 Nov 2025, not the full month (4,000)
    assert november.customers.change == approx(2675 / 3000 - 1)
    assert response.notes
    params = fake_bq.calls_for("trends_monthly")[0]["params"]
    assert params["end_date"] == date(2026, 11, 23)
    assert params["ly_month"] == date(2025, 11, 1)
    assert params["ly_end_date"] == date(2025, 11, 23)


def test_query_window_starts_a_year_early_and_range_is_checked(fake_bq):
    fake_bq.responses["trends_monthly"] = []
    get_trends(date(2026, 1, 15), date(2026, 3, 20))
    call = fake_bq.calls_for("trends_monthly")[0]
    assert call["params"]["window_start"] == date(2025, 1, 1)
    assert call["params"]["end_date"] == date(2026, 3, 31)
    # Salons = both Shortcuts systems; Typeform booking forms are not purchases
    assert "'Shopify', 'Shortcuts Enterprise', 'Shortcuts POS'" in call["sql"]

    client = TestClient(app)
    bad = client.get(
        "/api/trends/monthly", params={"start_month": "2026-05-01", "end_month": "2026-01-01"}
    )
    assert bad.status_code == 422
