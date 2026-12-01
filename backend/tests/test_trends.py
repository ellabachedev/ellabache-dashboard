"""Trends page: channels, year-on-year change, and no comparison for the month in progress."""

from datetime import date

from fastapi.testclient import TestClient

from app.main import app
from app.services import trends
from app.services.trends import get_trends


def _row(
    month: date, source: str, customers: int, new: int, ly_customers: int, ly_new: int
) -> dict:
    return {
        "month": month,
        "source": source,
        "customer_count": customers,
        "new_customer_count": new,
        "returning_customer_count": customers - new,
        "ly_customer_count": ly_customers,
        "ly_new_customer_count": ly_new,
        "ly_returning_customer_count": ly_customers - ly_new,
    }


# Oct 2026 values from customer_counts_monthly (checked 27 Nov 2026); Nov 2026 = month to date.
ROWS = [
    _row(date(2026, 10, 1), "Online", 1764, 528, 2000, 632),
    _row(date(2026, 10, 1), "Shortcuts ERP", 19862, 2803, 22000, 3568),
    _row(date(2026, 10, 1), "Online and Shortcuts ERP", 21554, 3210, 23900, 4042),
    _row(date(2026, 11, 1), "Online", 2675, 763, 3000, 1134),
    _row(date(2026, 11, 1), "Unknown source", 1, 1, 1, 1),
]


def test_channels_in_order_with_yoy_change(fake_bq, monkeypatch):
    monkeypatch.setattr(trends, "today_in_business_timezone", lambda: date(2026, 11, 27))
    fake_bq.responses["trends_monthly"] = ROWS
    response = get_trends(date(2026, 10, 1), date(2026, 11, 1))

    assert [c.channel for c in response.channels] == ["all", "salons", "online"]
    online = response.channels[2].months
    october = online[0]
    assert october.new_customers.value == 528
    assert round(october.new_customers.change, 4) == round(528 / 632 - 1, 4)
    assert october.to_date is False


def test_month_in_progress_is_not_compared(fake_bq, monkeypatch):
    monkeypatch.setattr(trends, "today_in_business_timezone", lambda: date(2026, 11, 27))
    fake_bq.responses["trends_monthly"] = ROWS
    response = get_trends(date(2026, 10, 1), date(2026, 11, 30))

    november = response.channels[2].months[1]
    assert november.to_date is True
    assert november.new_customers.change is None
    assert november.new_customers.previous == 1134
    assert response.notes  # explains why there is no change for this month


def test_months_are_rounded_and_range_checked(fake_bq):
    fake_bq.responses["trends_monthly"] = []
    get_trends(date(2026, 1, 15), date(2026, 3, 20))
    params = fake_bq.calls_for("trends_monthly")[0]["params"]
    assert params == {"start_month": date(2026, 1, 1), "end_month": date(2026, 3, 1)}

    client = TestClient(app)
    bad = client.get(
        "/api/trends/monthly", params={"start_month": "2026-05-01", "end_month": "2026-01-01"}
    )
    assert bad.status_code == 422
