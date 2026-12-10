"""Finished months are fetched from Shopify once; only the end date's month is fetched again."""

from datetime import date

from app.services.shopify_months import monthly_rows


def test_finished_months_are_reused_when_the_end_date_moves():
    calls = []

    def fetch(start, end):
        calls.append((start, end))
        return [{"month": start.isoformat()}]

    first = monthly_rows("test", date(2026, 1, 1), date(2026, 12, 8), fetch)
    monthly_rows("test", date(2026, 1, 1), date(2026, 12, 9), fetch)

    # Jan-Nov once (cached), then 1-8 Dec and 1-9 Dec
    assert calls == [
        (date(2026, 1, 1), date(2026, 11, 30)),
        (date(2026, 12, 1), date(2026, 12, 8)),
        (date(2026, 12, 1), date(2026, 12, 9)),
    ]
    assert [r["month"] for r in first.value] == ["2026-01-01", "2026-12-01"]


def test_a_range_inside_one_month_is_one_fetch():
    calls = []
    monthly_rows(
        "test2", date(2026, 12, 3), date(2026, 12, 9), lambda s, e: calls.append((s, e)) or []
    )
    assert calls == [(date(2026, 12, 3), date(2026, 12, 9))]
