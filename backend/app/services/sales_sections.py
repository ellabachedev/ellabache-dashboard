"""The page sections a sales page can show, and which rows each one covers.

Whitelist: only these SQL conditions can reach the query text (see docs/metrics.md).
"""

from typing import Literal

SalesSection = Literal["products", "treatments"]

SECTION_SCOPES: dict[str, str] = {
    # Every Product row, as in Looker (includes gift cards sold in salons). Verified 24 Nov 2026.
    "products": "item_type = 'Product'",
    # Salon treatments. is_revenue = 1 drops the $0 Typeform booking-form rows, which Looker's
    # "Total Bookings" does not count (1–23 Nov 2026: 16,937 vs Looker 16,941).
    # Verified 27 Nov 2026.
    "treatments": "item_type = 'Service' AND is_revenue = 1",
}

# Rows for the ranked lists ("Sales by category / state / salon" and the items table).
# Products leave out gift cards sold: they have their own "Gift cards sold" panel, so listing them
# again as products counted them twice on the page (owner's audit, 10 Dec 2026). The KPI cards
# keep SECTION_SCOPES (gift cards included, as in Looker).
LIST_SCOPES: dict[str, str] = {
    "products": f"{SECTION_SCOPES['products']} AND is_gift_card = 'Not Gift Card'",
    "treatments": SECTION_SCOPES["treatments"],
}
