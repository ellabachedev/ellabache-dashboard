"""Ads page campaign table rows: spend per campaign joined to Google Analytics sales.

Google campaigns get the sales of their own name (any name they had); Meta campaigns get the sales
of their type, split by spend (Meta's tracking tags use many name styles, see ad_campaign_types).
Salon local ads (Google "Store Location" campaigns) are listed with platform "salon_local" and their
own totals line, so the Google Ads totals still equal the Google Ads spend (owner, 11 Dec 2026).
"""

from collections import defaultdict

from app.schemas.ecommerce import AdCampaignRow, AdPlatformTotals
from app.services import metrics
from app.services.ad_campaign_types import LABELS, campaign_type, flag

PERIODS = ("current", "previous")


def build_rows(
    spend_rows: list[dict], google_sales: dict, meta_sales: dict
) -> tuple[list[AdCampaignRow], list[AdPlatformTotals]]:
    """Campaign rows (only campaigns that spent or sold in the chosen dates) and platform totals."""
    # {(platform, campaign_id): {period: bigquery row}}
    campaigns: dict[tuple[str, str], dict[str, dict]] = defaultdict(dict)
    for r in spend_rows:
        campaigns[(r["platform"], r["campaign_id"])][r["period"]] = r
    # Newest name decides the type; college Google campaigns are left out
    kinds = {
        key: campaign_type(key[0], (p.get("current") or p["previous"])["name"] or "")
        for key, p in campaigns.items()
    }
    listed = {key: kind for key, kind in kinds.items() if kind not in ("excluded", "unknown")}

    sales = {key: {p: 0.0 for p in PERIODS} for key in listed}
    estimated: dict[tuple[str, str], bool] = defaultdict(bool)
    unmatched = {"google": 0.0, "meta": 0.0, "salon_local": 0.0}
    _match_google(campaigns, kinds, listed, google_sales, sales, unmatched)
    _match_meta(campaigns, listed, meta_sales, sales, estimated, unmatched)

    rows = []
    for key, kind in listed.items():
        now, before = campaigns[key].get("current", {}), campaigns[key].get("previous", {})
        spend_now, spend_before = float(now.get("spend") or 0), float(before.get("spend") or 0)
        sales_now, sales_before = sales[key]["current"], sales[key]["previous"]
        if spend_now <= 0 and sales_now <= 0:
            continue
        platform_sales = float(now.get("platform_sales") or 0)
        ret_now = metrics.safe_divide(sales_now, spend_now)
        rows.append(
            AdCampaignRow(
                platform="salon_local" if kind == "salon_local" else key[0],
                campaign_id=key[1],
                name=(now or before)["name"] or "(no name)",
                campaign_type=kind,
                type_label=LABELS[kind],
                spend=metrics.kpi(round(spend_now, 2), round(spend_before, 2) or None),
                sales=metrics.kpi(round(sales_now, 2), round(sales_before, 2) or None),
                return_per_dollar=metrics.kpi(
                    ret_now, metrics.safe_divide(sales_before, spend_before)
                ),
                platform_sales=round(platform_sales, 2),
                platform_return=metrics.safe_divide(platform_sales, spend_now),
                sales_estimated=estimated[key],
                flag=flag(kind, spend_now, sales_now, ret_now),
            )
        )
    return rows, _totals(rows, unmatched)


def _match_google(campaigns, kinds, listed, google_sales, sales, unmatched) -> None:
    """Google Analytics sales → the Google campaign with that name (any name it had)."""
    by_name = {}
    for key, periods in campaigns.items():
        if key[0] == "google":
            for row in periods.values():
                for name in row["names"] or []:
                    by_name[name.strip().lower()] = key
    for period in PERIODS:
        for name, amount in google_sales[period].items():
            key = by_name.get(name.strip().lower())
            if key in listed:
                sales[key][period] += amount
            # "(not set)" or a name the Google Ads table doesn't know; college sales are dropped
            elif (
                (key is None or kinds.get(key) == "unknown")
                and period == "current"
                and campaign_type("google", name) != "excluded"
            ):
                kind = campaign_type("google", name)
                unmatched["salon_local" if kind == "salon_local" else "google"] += amount


def _match_meta(campaigns, listed, meta_sales, sales, estimated, unmatched) -> None:
    """Google Analytics sales of each Meta campaign type → that type's campaigns, split by spend."""
    for period in PERIODS:
        by_type: dict[str, float] = defaultdict(float)
        for name, amount in meta_sales[period].items():
            by_type[campaign_type("meta", name)] += amount
        for kind, amount in by_type.items():
            members = [
                key
                for key, k in listed.items()
                if key[0] == "meta" and k == kind and campaigns[key].get(period, {}).get("spend")
            ]
            spend_total = sum(float(campaigns[key][period]["spend"]) for key in members)
            if not members or spend_total <= 0:
                if period == "current":
                    unmatched["meta"] += amount
                continue
            for key in members:
                sales[key][period] += amount * float(campaigns[key][period]["spend"]) / spend_total
                if period == "current" and len(members) > 1:
                    estimated[key] = True


def _totals(rows: list[AdCampaignRow], unmatched: dict[str, float]) -> list[AdPlatformTotals]:
    totals = []
    for platform in ("google", "meta", "salon_local"):
        mine = [r for r in rows if r.platform == platform]
        # No salon line when no salon campaign ran in the dates
        if platform == "salon_local" and not mine and not unmatched[platform]:
            continue
        spend = sum(r.spend.value or 0 for r in mine)
        sales = sum(r.sales.value or 0 for r in mine)
        totals.append(
            AdPlatformTotals(
                platform=platform,
                spend=round(spend, 2),
                sales=round(sales, 2),
                return_per_dollar=metrics.safe_divide(sales, spend),
                platform_sales=round(sum(r.platform_sales for r in mine), 2),
                unmatched_sales=round(unmatched[platform], 2),
            )
        )
    return totals
