"""NPS over time page: score maths, months vs last year, points changes, comments, endpoints."""

from datetime import date

from fastapi.testclient import TestClient
from pytest import approx

from app.main import app
from app.services.filters import NpsFilters
from app.services.nps import get_nps_overview, nps_score
from app.services.nps_comments import get_nps_comments


def _row(period, month, responses, promoters, passives, detractors):
    return {
        "period": period,
        "month": month,
        "responses": responses,
        "promoters": promoters,
        "passives": passives,
        "detractors": detractors,
    }


# Real months, checked against BigQuery and Looker's NPS Over Time page 9 Dec 2026
ROWS = [
    _row("current", date(2026, 10, 1), 28, 23, 4, 1),  # NPS 79 (78.57 rounded, as Looker)
    _row("current", date(2026, 11, 1), 20, 14, 3, 3),  # NPS 55
    _row("previous", date(2025, 10, 1), 23, 22, 0, 1),  # NPS 91
    _row("previous", date(2025, 11, 1), 20, 16, 3, 1),  # NPS 75
]


def test_nps_score_rounds_like_looker():
    assert nps_score(23, 1, 28) == 79
    assert nps_score(14, 3, 20) == 55
    assert nps_score(1, 3, 4) == -50
    assert nps_score(0, 0, 0) is None


def test_months_and_summary_vs_last_year(fake_bq):
    fake_bq.responses["nps_monthly"] = ROWS
    fake_bq.responses["nps_trend"] = ROWS
    response = get_nps_overview(
        NpsFilters(start_date=date(2026, 10, 1), end_date=date(2026, 11, 30))
    )

    # Month charts: always 13 months, Nov 2025 to Nov 2026, whatever the dates
    assert len(response.months) == 13
    assert response.months[0].month == date(2025, 11, 1)
    october, november = response.months[-2:]
    assert october.nps == 79 and october.nps_last_year == 91
    assert november.responses == 20 and november.responses_last_year == 20
    assert not november.small_sample and not november.to_date
    summary = response.summary
    # Oct+Nov 2026: (37 − 4) ÷ 48 = 68.75 → 69; last year (38 − 2) ÷ 43 = 83.7 → 84
    assert summary.nps.value == 69 and summary.nps.previous == 84
    assert summary.nps.change == -15  # points, not percent
    assert summary.detractor_share.change == approx(4 / 48 - 2 / 43)
    assert summary.responses.change == approx(48 / 43 - 1)
    assert response.notes == []  # every month has 20+ answers


def test_small_months_get_a_note(fake_bq):
    rows = [_row("current", date(2026, 9, 1), 13, 10, 1, 2)]
    fake_bq.responses["nps_monthly"] = rows
    fake_bq.responses["nps_trend"] = rows
    response = get_nps_overview(NpsFilters(start_date=date(2026, 9, 1), end_date=date(2026, 9, 30)))
    assert response.months[-1].nps == 62
    assert response.months[-1].small_sample
    assert response.notes


def test_trend_is_13_months_with_part_month_to_date(fake_bq):
    fake_bq.responses["nps_monthly"] = []
    fake_bq.responses["nps_trend"] = []
    response = get_nps_overview(
        NpsFilters(start_date=date(2025, 11, 10), end_date=date(2025, 12, 9))
    )
    assert [m.month for m in response.months][::12] == [date(2024, 12, 1), date(2025, 12, 1)]
    assert response.months[-1].to_date and not response.months[0].to_date
    params = fake_bq.calls_for("nps_trend")[0]["params"]
    assert params["current_start"] == date(2024, 12, 1)
    assert params["current_end"] == date(2025, 12, 9)


def test_months_without_answers_are_kept(fake_bq):
    fake_bq.responses["nps_monthly"] = []
    fake_bq.responses["nps_trend"] = []
    response = get_nps_overview(NpsFilters(start_date=date(2024, 1, 1), end_date=date(2024, 3, 31)))
    assert [m.responses for m in response.months] == [0] * 13
    assert response.months[0].nps is None
    assert response.summary.nps.value is None
    assert response.notes == []


def test_comments_have_no_names_or_emails(fake_bq):
    fake_bq.responses["nps_comments"] = [
        {
            "answered_at": "2026-11-23T14:13:38",
            "score": 5,
            "category": "detractor",
            "comment": "Texture changed",
            "replied": True,
            "total_rows": 3,
        }
    ]
    filters = NpsFilters(start_date=date(2026, 11, 1), end_date=date(2026, 11, 30))
    response = get_nps_comments(filters, "detractor", "", 500, 0)

    assert response.total_rows == 3
    assert set(response.rows[0].model_dump()) == {
        "answered_at",
        "score",
        "category",
        "comment",
        "replied",
    }
    call = fake_bq.calls_for("nps_comments")[0]
    assert call["params"]["limit"] == 50  # capped
    assert call["params"]["category"] == "detractor"
    assert "ORDER BY datecreated DESC" in call["sql"]


def test_comments_sort_by_score(fake_bq):
    fake_bq.responses["nps_comments"] = []
    filters = NpsFilters(start_date=date(2026, 11, 1), end_date=date(2026, 11, 30))
    get_nps_comments(filters, "", "", 15, 0, "score", "asc")
    assert "ORDER BY rating ASC, datecreated DESC" in fake_bq.calls_for("nps_comments")[0]["sql"]


def test_endpoints(fake_bq):
    fake_bq.responses["nps_monthly"] = ROWS
    fake_bq.responses["nps_trend"] = ROWS
    fake_bq.responses["nps_comments"] = []
    client = TestClient(app)
    dates = "start_date=2026-10-01&end_date=2026-11-30"
    assert client.get(f"/api/nps/overview?{dates}").status_code == 200
    assert client.get(f"/api/nps/comments?{dates}&category=promoter").status_code == 200
    assert client.get(f"/api/nps/comments?{dates}&category=fans").status_code == 422
    assert client.get(f"/api/nps/comments?{dates}&sort_by=score&sort_dir=asc").status_code == 200
    assert client.get(f"/api/nps/comments?{dates}&sort_by=email").status_code == 422
    assert (
        client.get("/api/nps/overview?start_date=2026-11-30&end_date=2026-10-01").status_code == 422
    )
