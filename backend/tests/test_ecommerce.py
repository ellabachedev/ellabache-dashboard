"""Ecommerce channels page: Shopify totals, GA4 channels and booking steps, ad spend (all faked)."""

from datetime import date
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.clients import ga4, shopify
from app.clients.bigquery import DataSourceError
from app.main import app
from app.services import ecommerce_bookings as bookings
from app.services import ecommerce_channels as channels
from app.services import ecommerce_store as store
from app.services.ecommerce_ad_spend import get_ad_spend
from app.services.filters import EcommerceFilters
from app.services.ga4_reports import EB_CHANNEL

NOV = EcommerceFilters(start_date=date(2026, 11, 1), end_date=date(2026, 11, 30))


def test_store_kpis_compare_with_same_dates_last_year(monkeypatch: pytest.MonkeyPatch) -> None:
    queries: list[str] = []

    def fake(query: str, label: str) -> list[dict[str, Any]]:
        queries.append(query)
        if "SINCE 2026-11-01 UNTIL 2026-11-30" in query:
            row = {
                "sessions": "150000",
                "orders": "3750",
                "total_sales": "700000.5",
                "average_order_value": "150",
                "conversion_rate": "0.025",
            }
        else:
            row = {
                "sessions": "120000",
                "orders": "3600",
                "total_sales": "640000",
                "average_order_value": "160",
                "conversion_rate": "0.03",
            }
        return [row]

    monkeypatch.setattr(shopify, "shopifyql", fake)
    kpis = store.get_store(NOV).kpis

    assert any("SINCE 2025-11-01 UNTIL 2025-11-30" in q for q in queries)
    assert kpis.sessions.value == 150000 and kpis.sessions.change == pytest.approx(0.25)
    assert kpis.total_sales.value == 700000.5
    # Conversion is compared in points: 2.5% vs 3.0% = −0.5 points
    assert kpis.conversion_rate.change == pytest.approx(-0.005)


def test_store_empty_answer_gives_no_values(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(shopify, "shopifyql", lambda query, label: [])
    kpis = store.get_store(NOV).kpis
    assert kpis.orders.value is None and kpis.orders.change is None


def test_channel_rows_sorted_with_share_change_and_bookings() -> None:
    traffic = [
        {
            "dateRange": "current",
            EB_CHANNEL: "Direct",
            "sessions": "300",
            "transactions": "5",
            "purchaseRevenue": "500.5",
        },
        {
            "dateRange": "current",
            EB_CHANNEL: "Organic Search",
            "sessions": "700",
            "transactions": "9",
            "purchaseRevenue": "900",
        },
        {
            "dateRange": "previous",
            EB_CHANNEL: "Organic Search",
            "sessions": "500",
            "transactions": "1",
            "purchaseRevenue": "1",
        },
        {
            "dateRange": "previous",
            EB_CHANNEL: "Referral",
            "sessions": "10",
            "transactions": "0",
            "purchaseRevenue": "0",
        },
    ]
    booked = [
        {"dateRange": "current", EB_CHANNEL: "Organic Search", "eventCount": "40"},
        {"dateRange": "previous", EB_CHANNEL: "Organic Search", "eventCount": "99"},
    ]
    rows = channels.build_rows(traffic, booked)

    assert [r.channel for r in rows] == ["Organic Search", "Direct", "Referral"]
    search = rows[0]
    assert search.share == pytest.approx(0.7)
    assert search.sessions_change == pytest.approx(0.4)
    assert search.orders == 9 and search.bookings == 40
    # Direct had no visits last year: no change ratio rather than "+∞%"
    assert rows[1].sessions_change is None
    assert rows[2].sessions == 0 and rows[2].sessions_last_year == 10


def test_channels_endpoint_uses_eb_grouping(monkeypatch: pytest.MonkeyPatch) -> None:
    bodies: list[dict[str, Any]] = []

    def fake(body: dict[str, Any], label: str) -> list[dict[str, str]]:
        bodies.append(body)
        return []

    monkeypatch.setattr(ga4, "run_report", fake)
    result = channels.get_channels(NOV)
    assert result.rows == [] and result.total_sessions == 0
    assert all(b["dimensions"] == [{"name": EB_CHANNEL}] for b in bodies)
    assert bodies[0]["dateRanges"][1]["startDate"] == "2025-11-01"


def test_booking_rate_steps_and_missing_history(monkeypatch: pytest.MonkeyPatch) -> None:
    rows = [
        {"dateRange": "current", "eventName": "shortcuts_booknow_click", "eventCount": "4000"},
        {"dateRange": "current", "eventName": "shortcuts_selected_salon", "eventCount": "4400"},
        {"dateRange": "current", "eventName": "shortcuts_booking_success", "eventCount": "700"},
    ]
    monkeypatch.setattr(ga4, "run_report", lambda body, label: rows)
    result = bookings.get_bookings(NOV)

    assert result.kpis.bookings.value == 700
    assert result.kpis.conversion_rate.value == pytest.approx(0.175)
    # Nothing tracked in Nov 2025: no "vs 0 last year"
    assert result.kpis.clicks.previous is None and result.kpis.conversion_rate.change is None
    assert result.notes == [bookings.NO_HISTORY_NOTE]
    assert [s.key for s in result.steps][0] == "shortcuts_booknow_click"
    salon = next(s for s in result.steps if s.key == "shortcuts_selected_salon")
    assert salon.share_of_clicks == pytest.approx(1.1)


def test_booking_comparison_once_both_years_tracked() -> None:
    now = {"shortcuts_booknow_click": 1000, "shortcuts_booking_success": 150}
    before = {"shortcuts_booknow_click": 800, "shortcuts_booking_success": 100}
    kpis = bookings.build_kpis(now, before)
    assert kpis.conversion_rate.change == pytest.approx(0.15 - 0.125)
    assert kpis.clicks.change == pytest.approx(0.25)


def test_ad_spend_totals_and_months(fake_bq) -> None:
    fake_bq.responses["ecommerce_ad_spend"] = [
        {"period": "current", "platform": "google", "month": date(2026, 11, 1), "spend": 22591.46},
        {"period": "current", "platform": "meta", "month": date(2026, 11, 1), "spend": 29189.87},
        {"period": "previous", "platform": "google", "month": date(2025, 11, 1), "spend": 29734.3},
        {"period": "previous", "platform": "meta", "month": date(2025, 11, 1), "spend": 31428.83},
    ]
    result = get_ad_spend(NOV)

    assert result.kpis.total.value == pytest.approx(51781.33)
    assert result.kpis.meta.previous == pytest.approx(31428.83)
    assert len(result.months) == 1
    month = result.months[0]
    assert month.to_date is False and month.total_last_year == pytest.approx(61163.13)
    params = fake_bq.calls_for("ecommerce_ad_spend")[0]["params"]
    assert params["previous_start"] == date(2025, 11, 1)


def test_ad_spend_part_month_and_no_spend_last_year(fake_bq) -> None:
    fake_bq.responses["ecommerce_ad_spend"] = [
        {"period": "current", "platform": "meta", "month": date(2026, 11, 1), "spend": 100.0},
    ]
    filters = EcommerceFilters(start_date=date(2026, 11, 10), end_date=date(2026, 11, 20))
    result = get_ad_spend(filters)
    assert result.months[0].to_date is True
    assert result.kpis.google.value == 0 and result.kpis.google.previous is None


def test_dates_are_checked() -> None:
    client = TestClient(app)
    too_long = client.get(
        "/api/ecommerce/store", params={"start_date": "2025-01-01", "end_date": "2026-06-30"}
    )
    backwards = client.get(
        "/api/ecommerce/ad-spend", params={"start_date": "2026-11-30", "end_date": "2026-11-01"}
    )
    assert too_long.status_code == 422 and backwards.status_code == 422


def test_ga4_rows_are_parsed() -> None:
    payload = {
        "dimensionHeaders": [{"name": "eventName"}, {"name": "dateRange"}],
        "metricHeaders": [{"name": "eventCount"}],
        "rows": [
            {
                "dimensionValues": [{"value": "x"}, {"value": "current"}],
                "metricValues": [{"value": "5"}],
            }
        ],
    }
    assert ga4.parse_rows(payload) == [
        {"eventName": "x", "dateRange": "current", "eventCount": "5"}
    ]
    assert ga4.parse_rows({}) == []


def test_shopify_without_settings_says_not_connected(monkeypatch: pytest.MonkeyPatch) -> None:
    from app.config import get_settings

    settings = get_settings()
    monkeypatch.setattr(settings, "shopify_store", "")
    with pytest.raises(DataSourceError, match="not connected"):
        shopify.shopifyql("FROM sales SHOW orders", label="test")
