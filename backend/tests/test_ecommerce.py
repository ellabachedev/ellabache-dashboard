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
    # Conversion change is relative, like Shopify admin: 2.5% vs 3.0% = −16.7%
    assert kpis.conversion_rate.change == pytest.approx(-1 / 6)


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
        {"dateRange": "current", "eventName": "book_now_treatment_listing", "eventCount": "1000"},
        {"dateRange": "current", "eventName": "shortcuts_selected_salon", "eventCount": "4400"},
        {"dateRange": "current", "eventName": "shortcuts_booking_success", "eventCount": "700"},
    ]
    monkeypatch.setattr(ga4, "run_report", lambda body, label: rows)
    result = bookings.get_bookings(NOV)

    assert result.kpis.bookings.value == 700
    # The rate stays widget clicks only (CLAUDE.md §4): 700 ÷ 4,000
    assert result.kpis.conversion_rate.value == pytest.approx(0.175)
    # Nothing tracked in Nov 2025: no "vs 0 last year"
    assert result.kpis.clicks.previous is None and result.kpis.conversion_rate.change is None
    assert result.notes == [bookings.NO_HISTORY_NOTE]
    # Step 1 = widget clicks + website buttons (Looker's grouping): 4,000 + 1,000
    first = result.steps[0]
    assert (first.widget_count, first.website_count, first.count) == (4000, 1000, 5000)
    salon = next(s for s in result.steps if s.key == "shortcuts_selected_salon")
    assert salon.share_of_clicks == pytest.approx(0.88)
    assert (salon.lost, salon.lost_share) == (600, pytest.approx(0.12))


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
        {"period": "chart", "platform": "google", "month": date(2026, 11, 1), "spend": 22591.46},
        {"period": "chart", "platform": "meta", "month": date(2026, 11, 1), "spend": 29189.87},
        {"period": "chart", "platform": "meta", "month": date(2026, 1, 1), "spend": 500.0},
        {
            "period": "chart_last_year",
            "platform": "google",
            "month": date(2025, 11, 1),
            "spend": 29734.3,
        },
        {
            "period": "chart_last_year",
            "platform": "meta",
            "month": date(2025, 11, 1),
            "spend": 31428.83,
        },
    ]
    result = get_ad_spend(NOV)

    assert result.kpis.total.value == pytest.approx(51781.33)
    assert result.kpis.meta.previous == pytest.approx(31428.83)
    # The chart always shows 13 months ending with the end month, whatever the dates.
    assert len(result.months) == 13
    assert result.months[0].month == date(2025, 11, 1)
    assert result.months[2].total == pytest.approx(500.0)
    month = result.months[-1]
    assert month.to_date is False and month.total == pytest.approx(51781.33)
    assert month.total_last_year == pytest.approx(61163.13)
    params = fake_bq.calls_for("ecommerce_ad_spend")[0]["params"]
    assert params["previous_start"] == date(2025, 11, 1)
    assert params["months_start"] == date(2025, 11, 1)
    assert params["months_last_year_start"] == date(2024, 11, 1)


def test_salon_local_ads_are_shown_on_their_own(fake_bq) -> None:
    # Nov 2026 (BigQuery, 11 Dec 2026): 18 "Store Location" campaigns, $8,920.94
    fake_bq.responses["ecommerce_ad_spend"] = [
        {"period": "current", "platform": "google", "month": date(2026, 11, 1), "spend": 22591.46},
        {"period": "current", "platform": "meta", "month": date(2026, 11, 1), "spend": 29189.87},
        {
            "period": "current",
            "platform": "salon_local",
            "month": date(2026, 11, 1),
            "spend": 8920.94,
        },
        {
            "period": "chart",
            "platform": "salon_local",
            "month": date(2026, 11, 1),
            "spend": 8920.94,
        },
        {"period": "chart", "platform": "google", "month": date(2026, 11, 1), "spend": 22591.46},
    ]
    result = get_ad_spend(NOV)

    assert result.kpis.salon_local.value == pytest.approx(8920.94)
    assert result.kpis.salon_local.previous is None
    assert result.kpis.total.value == pytest.approx(51781.33)  # Google + Meta only
    assert result.kpis.all_ads.value == pytest.approx(51781.33 + 8920.94)
    assert result.months[-1].salon_local == pytest.approx(8920.94)
    assert result.months[-1].total == pytest.approx(22591.46)
    assert result.months[-1].all_ads == pytest.approx(22591.46 + 8920.94)


def test_ad_spend_part_month_and_no_spend_last_year(fake_bq) -> None:
    fake_bq.responses["ecommerce_ad_spend"] = [
        {"period": "current", "platform": "meta", "month": date(2026, 11, 1), "spend": 100.0},
    ]
    filters = EcommerceFilters(start_date=date(2026, 11, 10), end_date=date(2026, 11, 20))
    result = get_ad_spend(filters)
    # Only the month in progress is "to date"; earlier chart months are whole months.
    assert result.months[-1].to_date is True
    assert not any(m.to_date for m in result.months[:-1])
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


def test_shopify_throttle_wait_is_read() -> None:
    from datetime import UTC, datetime, timedelta

    from app.clients.shopify import _throttle_wait

    reset = (datetime.now(UTC) + timedelta(seconds=30)).isoformat()
    throttled = {
        "errors": [{"extensions": {"code": "THROTTLED", "cost": {"windowResetAt": reset}}}]
    }
    assert 29 <= _throttle_wait(throttled) <= 32
    assert _throttle_wait({"errors": [{"extensions": {"code": "OTHER"}}]}) is None
    assert _throttle_wait({"data": {}}) is None


def test_shopify_sessions_skip_bots() -> None:
    from datetime import date

    from app.services.shopify_reports import sales_query, sessions_query

    sessions = sessions_query(date(2026, 11, 9), date(2026, 12, 8))
    assert "FROM sessions" in sessions and "human_or_bot_session = 'human'" in sessions
    assert "human_or_bot_session" not in sales_query(date(2026, 11, 9), date(2026, 12, 8))
    assert "GROUP BY month" in sessions_query(date(2026, 1, 1), date(2026, 12, 8), by_month=True)


def test_traffic_sessions_months_by_year():
    from app.services.traffic_sessions import build_years, parse_rows

    by_month = parse_rows(
        [
            {"yearMonth": "202511", "sessions": "111606"},
            {"yearMonth": "202612", "sessions": "40696"},
        ]
    )
    years = build_years(by_month, 2025, date(2026, 12, 9))
    assert [y.year for y in years] == [2025, 2026]
    assert years[0].months[0].sessions == 111606 and not years[0].months[0].to_date
    assert years[1].months[0].month == 12 and years[1].months[0].to_date


def test_paid_search_campaign_types():
    from app.services.paid_search import campaign_type

    assert campaign_type("Ella Bache | AU | Search | Brand Core | Purchase") == "brand"
    assert campaign_type("GSQ | Search | Brand | BoF Ecomm") == "brand"
    assert campaign_type("Ella Bache | AU | Search | Non-Brand | Purchase") == "non_brand"
    assert campaign_type("Ella Bache | AU | PMAX | Generic | Purchase") == "non_brand"
    assert campaign_type("EB College - AU - Search - Brand - Core - Exact") == "excluded"
    assert campaign_type("Ella Bache | AU | Search | Ipswich | Store Location") == "excluded"
    assert campaign_type("(not set)") == "unknown"


def test_funnel_steps_and_drops():
    from app.services.ecommerce_funnel import biggest_drop, build_steps

    now = {
        "sessions": 102903,
        "browsed": 46148,
        "sessions_with_cart_additions": 8102,
        "sessions_that_reached_checkout": 5517,
        "sessions_that_completed_checkout": 3458,
    }
    before = {
        "sessions": 127044,
        "browsed": 60000,
        "sessions_with_cart_additions": 9385,
        "sessions_that_reached_checkout": 6854,
        "sessions_that_completed_checkout": 4360,
    }
    steps = build_steps(now, before)
    assert [s.key for s in steps] == ["visits", "browsed", "cart", "checkout", "purchase"]
    assert round(steps[4].of_visits.value, 4) == 0.0336  # = Shopify's conversion rate
    assert steps[0].of_previous is None and steps[0].lost is None
    assert steps[1].lost == 56755  # = Shopify's bounces
    assert round(steps[2].of_previous.value, 3) == 0.176  # 8,102 of 46,148 who looked around
    assert biggest_drop(steps) == "cart"


def test_shopify_visits_can_be_limited_to_australia():
    from datetime import date

    from app.services.shopify_reports import sessions_query

    au = sessions_query(date(2026, 11, 1), date(2026, 11, 30))
    everywhere = sessions_query(date(2026, 11, 1), date(2026, 11, 30), country="all")
    assert "session_country_code = 'AU'" in au
    assert "session_country_code" not in everywhere
    assert "human_or_bot_session = 'human'" in everywhere
