"""Trends page (rebuilt 8 Dec 2026 from the sales data; dates + salon / data source filters since
9 Dec 2026): channels, year-on-year pairing, partial months vs the same days last year."""

from datetime import date

from fastapi.testclient import TestClient
from pytest import approx

from app.main import app
from app.services.filters import TrendsFilters
from app.services.trends import get_trends

TOTALS = None  # month of the whole-period rows (score cards)


def _row(period, month, channel, customers, new, new_contact=None):
    return {
        "period": period,
        "month": month,
        "channel": channel,
        "customers": customers,
        "new_customers": new,
        "new_with_contact": new if new_contact is None else new_contact,
    }


# Online Oct 2026 values verified in BigQuery 8 Dec 2026 (same as the old upstream table)
ROWS = [
    _row("previous", date(2025, 10, 1), "online", 2000, 632),
    _row("current", date(2026, 10, 1), "online", 1764, 528),
    _row("current", date(2026, 10, 1), "salons", 22925, 3166, 2183),
    _row("current", date(2026, 10, 1), "all", 24610, 3551, 2568),
    _row("current", date(2026, 11, 1), "online", 2675, 763),  # in progress (to 23 Nov)
    _row("previous", date(2025, 11, 1), "online", 3000, 900),  # 1-23 Nov 2025 (same days)
    # Whole chosen period (score cards)
    _row("current", TOTALS, "online", 1764, 528),
    _row("previous", TOTALS, "online", 2000, 632),
]


def _filters(start, end, **choices):
    return TrendsFilters(start_date=start, end_date=end, **choices)


def test_channels_in_order_with_yoy_change(fake_bq):
    fake_bq.responses["trends_monthly"] = ROWS
    response = get_trends(_filters(date(2026, 10, 1), date(2026, 10, 31)))

    assert [c.channel for c in response.channels] == ["all", "salons", "online"]
    # The chart always shows 13 months up to the end date, whatever the start date
    months = response.channels[2].months
    assert len(months) == 13 and months[0].month == date(2025, 10, 1)
    october = months[-1]
    assert october.to_date is False
    assert october.customers.value == 1764
    assert october.new_customers.change == approx(528 / 632 - 1)
    assert october.returning_customers.value == 1764 - 528
    assert october.returning_customers.previous == 2000 - 632
    assert response.channels[1].months[-1].new_with_contact.value == 2183
    assert response.notes == []
    # Score cards: the chosen dates as a whole
    totals = response.channels[2].totals
    assert totals.customers.value == 1764 and totals.customers.previous == 2000
    assert totals.returning_customers.value == 1764 - 528


def test_month_in_progress_is_compared_with_the_same_days_last_year(fake_bq):
    # Test freshness: every source complete to 23 Nov 2026 (tests/conftest.py)
    fake_bq.responses["trends_monthly"] = ROWS
    response = get_trends(_filters(date(2026, 10, 1), date(2026, 11, 30)))

    november = response.channels[2].months[-1]
    assert november.to_date is True
    assert november.customers.previous == 3000
    assert november.customers.change == approx(2675 / 3000 - 1)
    assert response.notes
    params = fake_bq.calls_for("trends_monthly")[0]["params"]
    assert params["current_end"] == date(2026, 11, 23)
    assert params["previous_start"] == date(2025, 10, 1)
    assert params["previous_end"] == date(2025, 11, 23)
    assert params["chart_start"] == date(2025, 11, 1)
    assert params["chart_end"] == date(2026, 11, 23)
    assert params["chart_previous_end"] == date(2025, 11, 23)


def test_only_the_month_in_progress_is_to_date(fake_bq):
    # The chart starts on the 1st of a month, so only an unfinished last month is "to date"
    fake_bq.responses["trends_monthly"] = []
    response = get_trends(_filters(date(2026, 9, 15), date(2026, 10, 20)))
    months = response.channels[0].months
    assert months[-1].to_date is True
    assert not any(m.to_date for m in months[:-1])


def test_salon_and_data_source_filters_only_choose_who_is_counted(fake_bq):
    fake_bq.responses["trends_monthly"] = []
    get_trends(
        _filters(
            date(2026, 10, 1),
            date(2026, 10, 31),
            salon=("Ipswich",),
            data_source=("Shortcuts POS",),
        )
    )
    call = fake_bq.calls_for("trends_monthly")[0]
    assert call["params"]["salon"] == ["Ipswich"]
    assert call["params"]["data_source"] == ["Shortcuts POS"]
    # Filters sit in the activity step; first purchases ("new") are worked out from all rows
    activity, firsts = call["sql"].index("activity AS"), call["sql"].index("firsts AS")
    assert call["sql"].index("salon_name IN UNNEST(@salon)") > activity > firsts
    # Salons = both Shortcuts systems; Typeform booking forms are not purchases
    assert "'Shopify', 'Shortcuts Enterprise', 'Shortcuts POS'" in call["sql"]


def test_bad_dates_are_rejected():
    client = TestClient(app)
    backwards = client.get(
        "/api/trends/monthly", params={"start_date": "2026-05-01", "end_date": "2026-01-01"}
    )
    assert backwards.status_code == 422
    too_long = client.get(
        "/api/trends/monthly", params={"start_date": "2010-01-01", "end_date": "2026-01-01"}
    )
    assert too_long.status_code == 422
