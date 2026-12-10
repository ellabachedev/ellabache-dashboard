"""Online store funnel details: grouping Shopify values into plain-word groups."""

from app.services.funnel_groups import DIMENSIONS, build_group, merge


def _row(dim, value, visits, carts, checkouts, purchases):
    return {
        dim: value,
        "sessions": str(visits),
        "sessions_with_cart_additions": str(carts),
        "sessions_that_reached_checkout": str(checkouts),
        "sessions_that_completed_checkout": str(purchases),
    }


def _group(key, rows_now):
    _, title, dim, names = next(d for d in DIMENSIONS if d[0] == key)
    now = merge([_row(dim, *r) for r in rows_now], dim, names)
    return build_group(key, title, names, now, now)


def test_unknown_values_merge_into_other_and_go_last():
    g = _group(
        "source",
        [
            ("direct", 500, 50, 30, 20),
            (None, 10, 1, 1, 1),
            ("paid", 5, 0, 0, 0),
            ("search", 900, 60, 40, 30),
        ],
    )
    assert [r.key for r in g.rows] == ["search", "direct", "other"]
    assert g.rows[-1].rates.visits == 15
    assert g.rows[0].rates.bought_rate == 30 / 900
