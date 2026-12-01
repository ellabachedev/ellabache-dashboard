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
