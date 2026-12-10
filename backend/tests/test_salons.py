"""Salons Year on Year page: summary (all / active / inactive / per salon) and the monthly chart."""

from datetime import date

from fastapi.testclient import TestClient
from pytest import approx

from app.main import app
from app.services.periods import build_comparison_periods
from app.services.salons_monthly import add_months, is_partial

client = TestClient(app)
OCT = {"start_date": "2026-10-01", "end_date": "2026-10-31"}


def _row(period, level, salon, active, customers, returning, contact, contact_returning):
    return {
        "period": period,
        "level": level,
        "salon_label": salon,
        "active_label": active,
        "customers": customers,
        "returning_customers": returning,
        "contact_customers": contact,
        "contact_returning": contact_returning,
    }


# Totals verified in BigQuery 4 Dec 2026 (Oct 2026 vs Oct 2025); salon rows are made up.
SUMMARY_ROWS = [
    _row("current", "all", None, None, 22925, 20314, 21833, 20198),
    _row("previous", "all", None, None, 25441, 22121, 23978, 21958),
    _row("current", "status", None, "Yes", 22323, 19863, 21350, 19758),
    _row("current", "status", None, "No", 606, 452, 484, 441),
    _row("current", "salon", "Carindale", "Yes", 900, 800, 880, 795),
    _row("current", "salon", "Port Macquarie", "Yes", 1200, 1100, 1150, 1090),
    _row("previous", "salon", "Port Macquarie", "Yes", 1000, 900, 950, 890),
    # Visited last year only: not listed (no customers in the chosen period)
    _row("previous", "salon", "Closed Salon", "No", 50, 40, 45, 40),
]


def test_salons_summary_totals_and_rows(fake_bq):
    fake_bq.responses["salons_summary"] = SUMMARY_ROWS
    body = client.get("/api/salons/summary", params=OCT).json()

    total = body["total"]
    assert total["customers"]["value"] == 22925
    assert total["new_customers"]["value"] == 22925 - 20314  # 2,611, as in salons_data_yoy
    assert total["new_customers"]["previous"] == 25441 - 22121
    assert total["new_with_contact"]["value"] == 21833 - 20198
    assert body["active"]["customers"]["value"] == 22323
    assert body["inactive"]["customers"]["value"] == 606
    # Most customers first; salons with no customers this period are left out
    assert [s["salon"] for s in body["salons"]] == ["Port Macquarie", "Carindale"]
    assert body["salons"][0]["customers"]["previous"] == 1000
    assert body["salons"][1]["customers"]["change"] is None  # no last-year value


def test_salons_summary_is_salon_sources_only(fake_bq):
    fake_bq.responses["salons_summary"] = []
    client.get("/api/salons/summary", params=OCT | {"salon": "Carindale"})
    call = fake_bq.calls_for("salons_summary")[0]
    assert "data_source IN ('Shortcuts Enterprise', 'Shortcuts POS')" in call["sql"]
    assert call["params"]["salon"] == ["Carindale"]


def _month_row(period, month, group, customers, returning):
    return {
        "period": period,
        "month": month,
        "active_group": group,
        "customers": customers,
        "returning_customers": returning,
    }


def test_salons_monthly_shows_13_months_whatever_the_start_date(fake_bq):
    # Looker's three charts (All / Active / Inactive salons), Oct 2026 vs Oct 2025, verified
    fake_bq.responses["salons_monthly"] = [
        _month_row("current", date(2026, 10, 1), None, 22925, 20314),
        _month_row("previous", date(2025, 10, 1), None, 25441, 22121),
        _month_row("current", date(2026, 10, 1), "Yes", 22323, 19863),
        _month_row("previous", date(2025, 10, 1), "Yes", 25128, 21987),
        _month_row("current", date(2026, 10, 1), "No", 606, 452),
        _month_row("previous", date(2025, 10, 1), "No", 319, 136),
    ]
    params = {"start_date": "2026-09-01", "end_date": "2026-10-31"}
    body = client.get("/api/salons/monthly", params=params).json()

    # Always the last 13 months up to the end date (since 10 Dec 2026), not just Sep and Oct
    months = [m["month"] for m in body["months"]]
    assert len(months) == 13
    assert months[0] == "2025-10-01" and months[-1] == "2026-10-01"
    october = body["months"][-1]
    assert october["to_date"] is False
    assert october["all"]["customers"]["value"] == 22925
    assert october["all"]["customers"]["previous"] == 25441
    assert october["all"]["new_customers"]["value"] == 22925 - 20314
    assert october["active"]["customers"]["previous"] == 25128
    assert october["inactive"]["returning_customers"]["value"] == 452
    assert october["all"]["customers"]["change"] == approx(22925 / 25441 - 1)
    # Last year = the same dates one year earlier
    call = fake_bq.calls_for("salons_monthly")[0]
    assert call["params"]["current_start"] == date(2025, 10, 1)
    assert call["params"]["previous_start"] == date(2024, 10, 1)
    # The window and last year's dates overlap, so each row is matched to both periods
    assert "UNNEST([" in call["sql"]


def test_month_in_progress_is_marked_to_date():
    periods = build_comparison_periods(date(2026, 1, 1), date(2026, 12, 3), None)
    assert is_partial(date(2026, 12, 1), periods) is True
    assert is_partial(date(2026, 11, 1), periods) is False
    assert add_months(date(2026, 1, 1), -12) == date(2025, 1, 1)
