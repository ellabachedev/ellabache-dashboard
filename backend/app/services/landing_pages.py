"""Online store landing pages (Shopify `landing_page_path`) put into business groups.

Shopify's own page types are too broad (every salon, the Black Friday sale and the treatments list
were all "Custom Page" or "Collection"), so the page address is sorted here instead.
Checked on the 1,046 landing pages of 10 Nov – 9 Dec 2026 (owner asked for a Treatments group,
11 Dec 2026). Each address goes to the first group whose rule matches; the rest is "Other".
"""

# Group key -> name shown on the page (analytics / business terms)
LABELS = {
    "home": "Home page",
    "offers": "Sales & offers",
    "treatments": "Treatments",
    "gifts": "Gifts & gift cards",
    "collections": "Product categories",
    "products": "Product pages",
    "salons": "Salon pages & salon finder",
    "info": "Brand & info pages",
    "search": "Site search",
    "blog": "Blog",
    # Mostly people coming back to finish a purchase (links in emails, saved tabs)
    "checkout": "Cart, checkout & account",
}

# Collection names (after /collections/) that list salon treatments, not products to buy online
TREATMENT_COLLECTIONS = ("treatments", "treatment-packages", "beauty-treatments")
# /pages/ about the brand, campaigns, skin advice, jobs, franchising or policies
# (every other /pages/ address is a salon page or the salon finder)
INFO_PAGE_STARTS = (
    "about", "as-featured", "afterpay", "brand-", "careers", "college", "contact", "franchise",
    "holiday-delivery", "our-support", "pippa", "ella-bache-ceo", "policies", "privacy",
    "product-guide", "returns", "reviews", "salon-local-area", "salon-ordering", "salons-for-sale",
    "shipping", "submit-your-interest", "tafe", "terms", "training", "your-franchise",
    "b-partner", "backup-partner", "bold-blog", "ella-bache-just-bache", "ella-bache-online-skin",
    "glow-serum", "ha_booster", "mothers-day", "popup", "pre-post-tan", "retinol", "sign-up",
    "skin-solution", "sportscraft", "spray-tan", "the-art-of", "voucher-competition", "whats-on",
    "__audit",
)  # fmt: skip


def _collection_group(name: str) -> str:
    if "sale" in name or name == "black-friday":
        return "offers"
    is_treatment_list = name in TREATMENT_COLLECTIONS or name.endswith("-treatments")
    if is_treatment_list or name.startswith("waxing"):
        return "treatments"
    if "gift" in name:
        return "gifts"
    return "collections"


def _page_group(name: str) -> str:
    if "special-offers" in name:
        return "offers"
    if "gift" in name:
        return "gifts"
    return "info" if name.startswith(INFO_PAGE_STARTS) else "salons"


def landing_group(path: str | None) -> str | None:
    """Group key for a landing page address, or None when it fits no group."""
    if not path:
        return None
    parts = path.lower().split("?")[0].strip("/").split("/")
    first, name = parts[0], parts[1] if len(parts) > 1 else ""
    if first == "":
        return "home"
    if first == "collections" and name:
        return _collection_group(name)
    if first == "products" and name:
        return "gifts" if "gift-card" in name else "products"
    if first == "pages" and name:
        return _page_group(name)
    if first in ("cart", "checkout", "checkouts", "account"):
        return "checkout"
    return {"search": "search", "blogs": "blog"}.get(first)


class LandingPageNames:
    """Behaves like the {Shopify value: (key, label)} lists of the other splits (funnel_groups.py),
    but sorts each page address with landing_group() instead of looking it up."""

    def get(self, path: str | None, default: tuple[str, str]) -> tuple[str, str]:
        key = landing_group(path)
        return (key, LABELS[key]) if key else default

    def values(self) -> list[tuple[str, str]]:
        return list(LABELS.items())
