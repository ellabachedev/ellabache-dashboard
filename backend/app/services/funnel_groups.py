"""Online store funnel split by device, traffic source and landing page (Shopify, visits by people).

Shopify's own names are turned into plain words; tiny or unknown groups are merged into "Other".
Landing pages are grouped by their address (landing_pages.py), e.g. Treatments, Sales & offers,
Salon pages & salon finder.
"""

from collections import defaultdict
from typing import Any

from app.schemas.ecommerce import FunnelGroup, FunnelGroupRow
from app.services import metrics
from app.services.funnel_rates import add_counts, counts, rates
from app.services.landing_pages import LandingPageNames

OTHER = "other"
# (key, title, ShopifyQL dimension, {Shopify value: (key, label)})
DIMENSIONS = (
    (
        "device",
        "Device",
        "session_device_type",
        {
            "mobile": ("mobile", "Mobile"),
            "desktop": ("desktop", "Desktop"),
            "tablet": ("tablet", "Tablet"),
        },
    ),
    (
        "source",
        "Traffic source",
        "referrer_source",
        {
            "direct": ("direct", "Direct (typed in, bookmarks, apps)"),
            "search": ("search", "Search engines"),
            "social": ("social", "Social media"),
            "email": ("email", "Email"),
        },
    ),
    (
        "landing",
        "Landing page",
        "landing_page_path",
        LandingPageNames(),
    ),
)


def merge(rows: list[dict[str, Any]], dimension: str, names) -> dict[str, dict[str, int]]:
    """{group key: step counts}; values Shopify sends that we don't name go into "other"."""
    grouped: dict[str, list[dict[str, int]]] = defaultdict(list)
    for row in rows:
        key = names.get(row.get(dimension), (OTHER, ""))[0]
        grouped[key].append(counts(row))
    return {key: add_counts(parts) for key, parts in grouped.items()}


def build_group(
    key: str, title: str, names, now: dict[str, dict], before: dict[str, dict]
) -> FunnelGroup:
    labels = {k: label for k, label in names.values()} | {OTHER: "Other / not recorded"}
    total = sum(c["visits"] for c in now.values())
    rows = []
    for group_key, c in now.items():
        current = rates(c)
        last_year = rates(before[group_key]).bought_rate if group_key in before else None
        rows.append(
            FunnelGroupRow(
                key=group_key,
                label=labels[group_key],
                share_of_visits=metrics.safe_divide(c["visits"], total),
                rates=current,
                bought_rate_last_year=last_year,
                bought_rate_change=metrics.points_change(current.bought_rate, last_year).change,
            )
        )
    # Biggest first; "Other" always last
    rows.sort(key=lambda r: (r.key == OTHER, -r.rates.visits))
    return FunnelGroup(dimension=key, label=title, rows=rows)
