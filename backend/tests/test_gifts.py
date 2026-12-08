"""Gift products page: gift orders, offers worked out from the data, products and daily figures."""

from datetime import date

from fastapi.testclient import TestClient
from pytest import approx

from app.main import app
from app.services import gifts_calc as calc

client = TestClient(app)
D = date


def _line(order_id, day, value, sku, gift_type="Bonus Mini", qty=1, period="current"):
    return {
        "period": period,
        "day": day,
        "order_id": order_id,
        "order_value": value,
        "sku": sku,
        "title": f"Gift {sku}",
        "gift_type": gift_type,
        "image_url": f"https://cdn.shopify.com/{sku}.png",
        "quantity": qty,
    }


def test_each_order_counts_once_even_with_several_gifts():
    # Looker added the order value once per gift line (3 minis = 3× the order): never here
    lines = [_line("A", D(2026, 11, 2), 200.0, s) for s in ("43210", "43277", "51706")]
    orders = calc.orders_from_lines(lines)
    assert len(orders) == 1
    assert orders["A"].value == 200.0
    assert orders["A"].units == {"43210": 1, "43277": 1, "51706": 1}


def test_runs_split_when_a_gift_stops_for_more_than_three_days():
    days = [D(2026, 11, 1), D(2026, 11, 2), D(2026, 11, 5), D(2026, 11, 12)]
    # 2 -> 5 is a 2-day gap (same run); 5 -> 12 is a 6-day gap (new run)
    assert calc._runs(days) == [
        (D(2026, 11, 1), D(2026, 11, 5)),
        (D(2026, 11, 12), D(2026, 11, 12)),
    ]


def test_gifts_given_together_form_one_offer_and_types_stay_apart():
    lines = [
        _line("A", D(2026, 11, 23), 200.0, "43210"),
        _line("A", D(2026, 11, 23), 200.0, "43277"),
        _line("B", D(2026, 11, 26), 100.0, "43277"),
        _line("B", D(2026, 11, 26), 100.0, "43210"),
        _line("C", D(2026, 11, 24), 300.0, "43617", gift_type="GWP"),
    ]
    orders = calc.orders_from_lines(lines)
    info = calc.sku_info(lines)
    other_by_day = {D(2026, 11, 23): (2, 100.0), D(2026, 11, 24): (0, 0.0)}
    offers = calc.offers(orders, info, other_by_day)

    by_name = {o.name: o for o in offers}
    mini = by_name["Bonus Mini · 43210 + 43277"]
    assert (mini.start, mini.end) == (D(2026, 11, 23), D(2026, 11, 26))
    assert mini.orders == 2 and mini.sales == 300.0 and mini.units == 4
    assert mini.aov == 150.0
    assert mini.other_aov == 50.0  # 2 orders without a gift, $100, in the offer's dates
    assert mini.aov_uplift == approx(2.0)
    assert "GWP · 43617" in by_name


def test_products_count_units_orders_and_order_value():
    lines = [
        _line("A", D(2026, 11, 2), 200.0, "43277", qty=2),
        _line("B", D(2026, 11, 3), 100.0, "43277"),
    ]
    rows = calc.products(calc.orders_from_lines(lines), calc.sku_info(lines))
    assert rows[0].sku == "43277"
    assert (rows[0].units, rows[0].orders, rows[0].sales, rows[0].aov) == (3, 2, 300.0, 150.0)
    assert rows[0].image_url == "https://cdn.shopify.com/43277.png"


def test_daily_covers_every_day_and_splits_gift_and_other_orders():
    lines = [_line("A", D(2026, 11, 2), 200.0, "43277")]
    no_gift_by_day = {D(2026, 11, 2): (2, 300.0)}  # orders with no gift at all
    rows = calc.daily(calc.orders_from_lines(lines), no_gift_by_day, D(2026, 11, 1), D(2026, 11, 2))
    assert [r.day for r in rows] == [D(2026, 11, 1), D(2026, 11, 2)]
    assert (rows[1].gift_orders, rows[1].other_orders) == (1, 2)
    assert rows[1].gift_aov == 200.0 and rows[1].other_aov == 150.0
    assert rows[0].gift_aov is None


def test_gifts_endpoint_score_cards(fake_bq):
    fake_bq.responses["gifts_gift_lines"] = [
        _line("A", D(2026, 11, 2), 200.0, "43277"),
        _line("A", D(2026, 11, 2), 200.0, "43617", gift_type="GWP"),
        _line("B", D(2026, 11, 3), 100.0, "43277", qty=2),
        _line("Z", D(2025, 11, 3), 90.0, "43277", period="previous"),
    ]
    fake_bq.responses["gifts_daily_orders"] = [
        {"period": "current", "day": D(2026, 11, 2), "orders": 4, "sales": 500.0},
        {"period": "current", "day": D(2026, 11, 3), "orders": 2, "sales": 200.0},
        {"period": "previous", "day": D(2025, 11, 3), "orders": 3, "sales": 270.0},
    ]
    body = client.get(
        "/api/gifts/summary", params={"start_date": "2026-11-01", "end_date": "2026-11-30"}
    ).json()
    k = body["kpis"]
    assert k["gift_orders"]["value"] == 2 and k["gift_orders"]["previous"] == 1
    assert k["gift_sales"]["value"] == 300.0
    assert k["gift_share"]["value"] == approx(2 / 6)
    assert k["gift_aov"]["value"] == 150.0
    assert k["other_aov"]["value"] == approx(400.0 / 4)
    assert k["units_bonus_mini"]["value"] == 3 and k["units_gwp"]["value"] == 1
    sql = fake_bq.calls_for("gifts_gift_lines")[0]["sql"]
    assert "li.price = 0" in sql and "raw.gift_products" in sql


def test_two_offers_on_the_same_dates_stay_apart_when_given_in_different_orders():
    # Like BOGOS "GWP 43617 + 43879" and "GWP 43778 + 43817", both from 23 Nov 2026
    day = D(2026, 11, 23)
    lines = [
        _line("A", day, 200.0, "43617", gift_type="GWP"),
        _line("A", day, 200.0, "43879", gift_type="GWP"),
        _line("B", day, 300.0, "43778", gift_type="GWP"),
        _line("B", day, 300.0, "43817", gift_type="GWP"),
    ]
    offers = calc.offers(calc.orders_from_lines(lines), calc.sku_info(lines), {})
    assert sorted(o.name for o in offers) == ["GWP · 43617 + 43879", "GWP · 43778 + 43817"]


def test_a_spend_more_tier_is_its_own_offer():
    # 23 Nov 2026: every order with 43617 + 43879 also got 43778 + 43817, but 3x as many orders
    # got only 43778 + 43817 -> two offers (a base gift and a "spend more" tier)
    day = D(2026, 11, 23)
    lines = []
    for n in range(3):
        lines += [_line(f"B{n}", day, 200.0, s, gift_type="GWP") for s in ("43778", "43817")]
    lines += [
        _line("T", day, 400.0, s, gift_type="GWP") for s in ("43617", "43879", "43778", "43817")
    ]
    offers = calc.offers(calc.orders_from_lines(lines), calc.sku_info(lines), {})
    assert sorted(o.name for o in offers) == ["GWP · 43617 + 43879", "GWP · 43778 + 43817"]


def test_gift_type_filter_keeps_without_a_gift_as_no_gift_at_all(fake_bq):
    fake_bq.responses["gifts_gift_lines"] = [
        _line("A", D(2026, 11, 2), 200.0, "43277"),  # Bonus Mini order
        _line("B", D(2026, 11, 2), 300.0, "43617", gift_type="GWP"),  # GWP order
    ]
    fake_bq.responses["gifts_daily_orders"] = [
        {"period": "current", "day": D(2026, 11, 2), "orders": 4, "sales": 700.0},
    ]
    params = {"start_date": "2026-11-01", "end_date": "2026-11-30", "gift_type": "GWP"}
    body = client.get("/api/gifts/summary", params=params).json()
    k = body["kpis"]
    assert k["gift_orders"]["value"] == 1 and k["gift_sales"]["value"] == 300.0
    assert k["units_bonus_mini"]["value"] == 0 and k["units_gwp"]["value"] == 1
    # "Without a gift" = the 2 orders with no gift ($200), not the Bonus Mini order
    assert k["other_aov"]["value"] == 100.0
    assert [p["sku"] for p in body["products"]] == ["43617"]


def test_unknown_gift_type_is_rejected(fake_bq):
    params = {"start_date": "2026-11-01", "end_date": "2026-11-30", "gift_type": "Freebie"}
    assert client.get("/api/gifts/summary", params=params).status_code == 422
