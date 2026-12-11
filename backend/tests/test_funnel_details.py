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


def test_landing_pages_are_grouped_by_address():
    from app.services.landing_pages import landing_group

    cases = {
        "/": "home",
        "/collections/black-friday": "offers",
        "/collections/mid-season-sale": "offers",
        "/collections/treatments": "treatments",
        "/collections/body-treatments": "treatments",
        "/collections/waxing-and-hair-reduction": "treatments",
        "/collections/treatment-products": "collections",
        "/collections/gifting": "gifts",
        "/products/gift-card": "gifts",
        "/products/special-eye-cream": "products",
        "/collections/cleansers": "collections",
        "/pages/portmacquarie": "salons",
        "/pages/find-a-salon": "salons",
        "/pages/Mordialloc": "salons",
        "/pages/franchise": "info",
        "/pages/contact-us": "info",
        "/search": "search",
        "/blogs/news/some-post": "blog",
        "/cart": "checkout",
        "/checkouts/cn/abc": "checkout",
        "/policies/terms": None,
        None: None,
    }
    for path, group in cases.items():
        assert landing_group(path) == group, path


def test_landing_split_uses_business_names_and_other():
    g = _group(
        "landing",
        [
            ("/collections/treatments", 400, 10, 5, 2),
            ("/pages/ipswich", 300, 3, 1, 0),
            ("/pages/carindale", 200, 2, 1, 1),
            ("/policies/privacy", 5, 0, 0, 0),
        ],
    )
    assert [(r.key, r.label, r.rates.visits) for r in g.rows] == [
        ("salons", "Salon pages & salon finder", 500),
        ("treatments", "Treatments", 400),
        ("other", "Other / not recorded", 5),
    ]
