"""Ads page campaign table: campaign types, warning flags and sales matching (no outside calls)."""

from app.services.ad_campaign_rows import build_rows
from app.services.ad_campaign_types import flag, meta_type
from app.services.ad_campaigns import search_rows, sort_rows


def test_meta_type_reads_the_goal_word():
    assert meta_type("Ella Baché_AU_FBIG_Performance_DPA (ROI)_03 Jun '25 - TBC_All") == "catalogue"
    assert meta_type("dpa-alwayson") == "catalogue"
    assert meta_type("Ella Baché_AU_FBIG_Performance_ASC (ATC)_21 May '26") == "shopping"
    assert meta_type("..._Consideration (Website Conversions)_...") == "website_sales"
    assert meta_type("Test+25-44+(Purchase)") == "website_sales"
    assert meta_type("..._Traffic (Landing Page Views)_...") == "traffic"
    assert meta_type("..._Awareness (Reach)_...") == "awareness"
    assert meta_type("12345") == "other"


def test_flags():
    assert flag("traffic", 700, 0, 0) == "not_for_sales"
    assert flag("non_brand", 220, 0, 0) == "no_sales"
    assert flag("catalogue", 20000, 13000, 0.65) == "below_one"
    assert flag("brand", 10000, 65000, 6.5) is None
    assert flag("non_brand", 50, 0, 0) is None  # too small to judge


def _spend(platform, cid, period, name, spend, platform_sales=0):
    return {
        "platform": platform,
        "campaign_id": cid,
        "period": period,
        "name": name,
        "names": [name],
        "spend": spend,
        "platform_sales": platform_sales,
    }


def test_build_rows_matches_google_by_name_and_meta_by_type():
    spend = [
        _spend("google", "1", "current", "EB | Search | Brand Core", 100, 900),
        _spend("google", "1", "previous", "EB | Search | Brand Core", 80),
        _spend("google", "2", "current", "EB College - Brand", 50),  # left out
        _spend("meta", "a", "current", "X_Performance_DPA (ROI)", 300),
        _spend("meta", "b", "current", "Y_Performance_DPA (ROI) v2", 100),
    ]
    google = {
        "current": {"eb | search | brand core": 500.0, "(not set)": 40.0},
        "previous": {"EB | Search | Brand Core": 160.0},
    }
    meta = {"current": {"dpa-alwayson": 200.0, "unknown thing": 10.0}, "previous": {}}
    rows, totals = build_rows(spend, google, meta)
    by_id = {r.campaign_id: r for r in rows}
    assert set(by_id) == {"1", "a", "b"}
    assert by_id["1"].sales.value == 500 and by_id["1"].return_per_dollar.value == 5
    assert by_id["1"].return_per_dollar.previous == 2
    assert by_id["1"].platform_return == 9
    # $200 of DPA sales split 3:1 by spend, marked as estimated
    assert by_id["a"].sales.value == 150 and by_id["b"].sales.value == 50
    assert by_id["a"].sales_estimated
    google_total, meta_total = totals
    assert google_total.spend == 100 and google_total.unmatched_sales == 40
    assert meta_total.spend == 400 and meta_total.unmatched_sales == 10


def test_search_and_sort():
    spend = [
        _spend("google", "1", "current", "Brand Core", 100),
        _spend("google", "2", "current", "Generic RLSA", 300),
    ]
    rows, _ = build_rows(spend, {"current": {}, "previous": {}}, {"current": {}, "previous": {}})
    assert [r.campaign_id for r in sort_rows(rows, "spend", "desc")] == ["2", "1"]
    assert [r.campaign_id for r in sort_rows(rows, "name", "asc")] == ["1", "2"]
    assert [r.campaign_id for r in search_rows(rows, "rlsa")] == ["2"]
    assert [r.campaign_id for r in search_rows(rows, "non-brand")] == ["2"]


def test_salon_local_ads_are_listed_on_their_own():
    # Real Nov 2026 example: Carindale "Store Location" campaign, $749.88 spend
    spend = [
        _spend("google", "1", "current", "EB | Search | Brand Core", 100),
        _spend(
            "google",
            "9",
            "current",
            "Ella Bache | AU | Search | Carindale | Store Location",
            749.88,
            101.48,
        ),
    ]
    google = {
        "current": {"ella bache | au | search | carindale | store location": 20.0},
        "previous": {},
    }
    rows, totals = build_rows(spend, google, {"current": {}, "previous": {}})
    salon = next(r for r in rows if r.campaign_id == "9")
    assert salon.platform == "salon_local"
    assert salon.campaign_type == "salon_local" and salon.sales.value == 20
    assert salon.flag == "not_for_sales"  # aims at salon visits, not online sales
    google_total, meta_total, salon_total = totals
    assert google_total.spend == 100  # Google Ads total = Ads spend, without salon ads
    assert salon_total.platform == "salon_local" and salon_total.spend == 749.88
    # No salon line when no salon campaign ran
    _, totals = build_rows(
        spend[:1], {"current": {}, "previous": {}}, {"current": {}, "previous": {}}
    )
    assert [t.platform for t in totals] == ["google", "meta"]
