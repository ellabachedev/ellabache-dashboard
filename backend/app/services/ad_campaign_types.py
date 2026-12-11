"""Ads page campaign table: what kind of campaign each one is, and the warning flag on each row.

Google Ads uses the brand rule of the brand vs non-brand section (paid_search.campaign_type).
Meta Ads: the goal word the ad team puts in the campaign name ("DPA", "ASC (ATC)", "Traffic" …).
Meta's tracking tags (utm_campaign) are written in many styles ("dpa-alwayson", the full name, an
ID), so Google Analytics sales are matched to Meta campaigns by this type, not by exact name.
"""

import re

from app.services.paid_search import campaign_type as google_type

# Plain-word labels shown in the table
LABELS = {
    "brand": "Brand search",
    "non_brand": "Non-brand",
    "catalogue": "Catalogue (DPA)",
    "shopping": "Shopping (ASC)",
    "website_sales": "Website sales",
    "traffic": "Traffic",
    "awareness": "Awareness",
    "leads": "Leads",
    "other": "Other",
    "salon_local": "Local search for one salon",
}
# Campaigns whose goal is visits, being seen, sign-ups or salon bookings, not online sales:
# $0 sales is expected
NOT_FOR_SALES = {"traffic", "awareness", "leads", "salon_local"}
MIN_SPEND_FOR_FLAG = 100  # smaller campaigns get no warning (too little to judge)


def meta_type(name: str) -> str:
    """Meta campaign goal from its name, e.g. "…_Performance_DPA (ROI)_…" → catalogue.
    Also reads Google Analytics' versions of the name ("dpa-alwayson", "+" for spaces)."""
    text = name.lower().replace("+", " ")
    if "dpa" in text or "catalog" in text:
        return "catalogue"
    if re.search(r"\b(asc|atc)\b", text) or "advantage" in text:
        return "shopping"
    if re.search(r"consideration|conversion|purchase|\bsales\b", text):
        return "website_sales"
    if re.search(r"traffic|\blpv\b|landing page", text):
        return "traffic"
    if "awareness" in text or "reach" in text:
        return "awareness"
    if "lead" in text:
        return "leads"
    return "other"


def is_salon_local(name: str) -> bool:
    """Google Ads "Store Location" campaigns: one local search ad per salon (salon local ads)."""
    return "store location" in name.lower()


def campaign_type(platform: str, name: str) -> str:
    """Type key for any campaign. Google: "salon_local" for salon local ads, "excluded" for college
    campaigns, "unknown" when the name fits no rule."""
    if platform == "google" and is_salon_local(name):
        return "salon_local"
    return google_type(name) if platform == "google" else meta_type(name)


def flag(kind: str, spend: float, sales: float, return_per_dollar: float | None) -> str | None:
    """A short warning for the chosen dates, or None:
    not_for_sales  the campaign aims at visits or being seen, so no direct sales is expected;
    no_sales       money spent but no sales tracked;
    below_one      each $1 brought back less than $1 (Google Analytics sales)."""
    if spend < MIN_SPEND_FOR_FLAG:
        return None
    if kind in NOT_FOR_SALES:
        return "not_for_sales"
    if sales <= 0:
        return "no_sales"
    if return_per_dollar is not None and return_per_dollar < 1:
        return "below_one"
    return None
