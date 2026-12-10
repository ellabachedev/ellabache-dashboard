"""BOGOS: read-only client, product codes from offer names, the Gift offers table rows."""

from datetime import date

import pytest
from fastapi.testclient import TestClient

from app.clients import bogos as client
from app.clients.bigquery import DataSourceError
from app.config import get_settings
from app.main import app
from app.services import bogos_offers
from app.services import gifts_calc as calc
from app.services.gifts_offers import UNTAGGED, gift_type_of, offer_rows
from app.services.gifts_offers_page import BOGOS_UNAVAILABLE

api = TestClient(app)

# The real client function, kept before the test fixture swaps in a fake.
REAL_GET_GIFT_OFFERS = client.get_gift_offers

OFFERS = [
    {"id": 1, "title": "GWP Oct 19 - Nov 22 43786", "status": False},
    {"id": 2, "title": "Bonus Mini Nov 16 - Nov 22 51706 + 43660 + 43776", "status": False},
    {"id": 3, "title": "Bonus Mini Nov 23 - Nov 26 43210 + 51706 + 43277", "status": False},
    {"id": 4, "title": "Bonus Mini Nov 30- Dec 6 43210 + 43277", "status": False},
    {"id": 5, "title": "Bonus Mini Nov 30- Dec 6 43210 + 43277", "status": True},
    {"id": 6, "title": "GWP Nov 23 - Dec 25 43778 + 43817", "status": True},
    {"id": 7, "title": "Bonus Mini Aug 3 2026  - 43210 + 52836 + 51737", "status": False},
]


def parsed():
    return [bogos_offers.parse_offer(item) for item in OFFERS]


def test_codes_are_five_digit_numbers_and_never_the_year():
    offer = bogos_offers.parse_offer(OFFERS[6])
    assert offer.skus == {"43210", "52836", "51737"}
    assert offer.name == "Bonus Mini Aug 3 2026 - 43210 + 52836 + 51737"


def _line(order_id, day, value, sku, gift_type="GWP", offers=None):
    return {
        "bogos_offer_ids": offers,
        "period": "current",
        "day": day,
        "order_id": order_id,
        "order_value": value,
        "sku": sku,
        "title": f"Gift {sku}",
        "gift_type": gift_type,
        "image_url": None,
        "quantity": 1,
    }


def _rows(lines, catalog=None):
    orders, info = calc.orders_from_lines(lines), calc.sku_info(lines)
    rows = offer_rows(orders, info, parsed(), catalog or {})
    return {r.id: r for r in rows}


def test_gift_type_comes_from_the_offer_name():
    assert gift_type_of("GWP Nov 23 - Dec 25 43778 + 43817") == "GWP"
    assert gift_type_of("Bonus Mini Nov 30- Dec 6 43210 + 43277") == "Bonus Mini"
    assert gift_type_of("Holiday deal 43210") == "Other"


def test_orders_follow_the_bogos_tag_like_bogos_own_report():
    # Like 9 Dec 2026: order A tagged with 3 offers, order B with offer 6 only. Offer 5 is named
    # "43210 + 43277" but now gives 51706 + 52836: the tag still counts the order for it.
    day = date(2026, 12, 9)
    lines = [
        _line("A", day, 300.0, "43778", offers="6-3-5"),
        _line("A", day, 300.0, "43817", offers="6-3-5"),
        _line("A", day, 300.0, "51706", "Bonus Mini", offers="6-3-5"),
        _line("A", day, 300.0, "52836", "Bonus Mini", offers="6-3-5"),
        _line("B", day, 100.0, "43778", offers="6"),
        _line("C", day, 50.0, "43851"),  # a $0 gift with no BOGOS tag
    ]
    rows = _rows(lines, {"43210": ("Mini cleanser", "https://cdn/x.png")})

    # Switched on first, then newest; the untagged row last
    assert list(rows)[:2] == [6, 5] and list(rows)[-1] is None
    gwp = rows[6]
    assert (gwp.orders, gwp.units, gwp.sales, gwp.aov) == (2, 3, 400.0, 200.0)
    assert [g.sku for g in gwp.gifts] == ["43778", "43817"]
    # Offer 3's name codes (43210, 51706, 43277) take 51706; offer 5 gets what is left
    assert rows[3].orders == 1 and [g.sku for g in rows[3].gifts] == ["51706"]
    assert rows[5].orders == 1 and rows[5].sales == 300.0
    assert [g.sku for g in rows[5].gifts] == ["52836"]
    # Not given: still a row, with the codes in its name and photos from the gift list
    assert rows[4].orders == 0 and rows[4].first_given is None
    assert rows[4].gifts[0].title == "Mini cleanser"
    assert rows[None].name == UNTAGGED and rows[None].orders == 1


def test_an_offer_no_longer_in_bogos_still_gets_its_orders():
    rows = _rows([_line("A", date(2026, 12, 9), 80.0, "43786", offers="999")])
    assert rows[999].orders == 1 and "no longer in BOGOS" in rows[999].name
    assert rows[999].gift_type == "GWP"


def test_gift_type_filter_keeps_offers_of_that_type(fake_bq, no_live_bogos):
    no_live_bogos.extend(OFFERS)
    fake_bq.responses["gifts_gift_lines"] = []
    fake_bq.responses["gifts_daily_orders"] = []
    params = {"start_date": "2026-11-01", "end_date": "2026-11-30", "view": "all"}
    body = api.get("/api/gifts/offers", params={**params, "gift_type": "GWP"}).json()
    assert {o["gift_type"] for o in body["offers"]} == {"GWP"} and body["total"] == 2


def test_offers_come_ten_at_a_time(fake_bq, no_live_bogos):
    # 25 offers: page 1 = rows 1-10, "Load more" = 11-20, then 21-25 and no next page
    no_live_bogos.extend(
        {"id": n, "title": f"GWP test {40000 + n}", "status": n == 3} for n in range(1, 26)
    )
    fake_bq.responses["gifts_gift_lines"] = [
        _line("A", date(2026, 11, 24), 200.0, "40007", offers="7")
    ]
    fake_bq.responses["gifts_daily_orders"] = []
    params = {"start_date": "2026-11-01", "end_date": "2026-11-30", "view": "all"}

    first = api.get("/api/gifts/offers", params=params).json()
    assert first["total"] == 25 and first["next_offset"] == 10 and len(first["offers"]) == 10
    # Switched on first, then the one given in these dates, then newest
    assert [o["id"] for o in first["offers"][:3]] == [3, 7, 25]
    assert first["counts"] == {"dates": 2, "live": 1, "all": 25}

    second = api.get("/api/gifts/offers", params={**params, "offset": 10}).json()
    assert [o["id"] for o in second["offers"]] == list(range(17, 7, -1))[:10]
    last = api.get("/api/gifts/offers", params={**params, "offset": 20}).json()
    assert len(last["offers"]) == 5 and last["next_offset"] is None

    on_now = api.get("/api/gifts/offers", params={**params, "view": "live"}).json()
    assert [o["id"] for o in on_now["offers"]] == [3]
    assert api.get("/api/gifts/offers", params={**params, "limit": 500}).status_code == 422


def test_page_still_works_when_bogos_is_down(monkeypatch, fake_bq):
    def down():
        raise DataSourceError("down")

    monkeypatch.setattr(client, "get_gift_offers", down)
    fake_bq.responses["gifts_gift_lines"] = [_line("A", date(2026, 11, 24), 200.0, "43778")]
    fake_bq.responses["gifts_daily_orders"] = []
    params = {"start_date": "2026-11-01", "end_date": "2026-11-30"}
    body = api.get("/api/gifts/summary", params=params).json()
    assert body["notes"] == []
    assert body["kpis"]["gift_orders"]["value"] == 1
    offers = api.get("/api/gifts/offers", params=params).json()
    assert offers["available"] is False and offers["offers"] == []
    assert offers["notes"] == [BOGOS_UNAVAILABLE]


def test_client_only_reads(monkeypatch):
    """The client sends GET requests only, with a short-lived signed token."""
    calls = []

    class Reply:
        status_code = 200

        def json(self):
            return OFFERS

    def fake_get(url, params, headers, timeout):
        calls.append((url, params, headers))
        return Reply()

    def no_post(*args, **kwargs):
        pytest.fail("BOGOS must never be POSTed to")

    monkeypatch.setattr(client.requests, "get", fake_get)
    monkeypatch.setattr(client.requests, "post", no_post)
    settings = get_settings()
    monkeypatch.setattr(settings, "bogos_shop", "test-shop.myshopify.com")
    monkeypatch.setattr(settings, "bogos_secret_key", "test-secret")

    assert len(REAL_GET_GIFT_OFFERS()) == len(OFFERS)
    url, params, headers = calls[0]
    assert url.endswith("/app/offers/gifts")
    assert params == {"shop": "test-shop.myshopify.com"}
    assert headers["Authorization"].startswith("Bearer ")
    assert headers["Authorization"].count(".") == 2  # a signed token: header.body.signature
    assert "test-secret" not in str(headers)
