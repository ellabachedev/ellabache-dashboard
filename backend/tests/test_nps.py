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
    response = get_nps_overview(
        NpsFilters(start_date=date(2026, 10, 1), end_date=date(2026, 11, 30))
    )

    october, november = response.months
    assert october.nps == 79 and october.nps_last_year == 91
    assert november.responses == 20 and november.responses_last_year == 20
    summary = response.summary
    # Oct+Nov 2026: (37 − 4) ÷ 48 = 68.75 → 69; last year (38 − 2) ÷ 43 = 83.7 → 84
    assert summary.nps.value == 69 and summary.nps.previous == 84
    assert summary.nps.change == -15  # points, not percent
    assert summary.detractor_share.change == approx(4 / 48 - 2 / 43)
    assert summary.responses.change == approx(48 / 43 - 1)
    assert response.notes == []  # every month has 20+ answers


def test_small_months_get_a_note(fake_bq):
    fake_bq.responses["nps_monthly"] = [_row("current", date(2026, 9, 1), 13, 10, 1, 2)]
    response = get_nps_overview(NpsFilters(start_date=date(2026, 9, 1), end_date=date(2026, 9, 30)))
    assert response.months[0].nps == 62
    assert response.notes


def test_months_without_answers_are_kept(fake_bq):
    fake_bq.responses["nps_monthly"] = []
    response = get_nps_overview(NpsFilters(start_date=date(2024, 1, 1), end_date=date(2024, 3, 31)))
    assert [m.responses for m in response.months] == [0, 0, 0]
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
            "reply": "We emailed you",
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
        "reply",
    }
    params = fake_bq.calls_for("nps_comments")[0]["params"]
    assert params["limit"] == 50  # capped
    assert params["category"] == "detractor"


def test_endpoints(fake_bq):
    fake_bq.responses["nps_monthly"] = ROWS
    fake_bq.responses["nps_comments"] = []
    client = TestClient(app)
    dates = "start_date=2026-10-01&end_date=2026-11-30"
    assert client.get(f"/api/nps/overview?{dates}").status_code == 200
    assert client.get(f"/api/nps/comments?{dates}&category=promoter").status_code == 200
    assert client.get(f"/api/nps/comments?{dates}&category=fans").status_code == 422
    assert (
        client.get("/api/nps/overview?start_date=2026-11-30&end_date=2026-10-01").status_code == 422
    )
