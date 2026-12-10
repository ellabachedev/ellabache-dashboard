"""One clean name per item category (the source systems spell some categories two ways).

Merged after checking the category list in BigQuery (Dec 2025 – Dec 2026, 10 Dec 2026).
Used by the filter bar, the filter options and the "By category" charts, so they always agree.
"""

NO_CATEGORY = "(No category)"

# Source spelling (lower case, trimmed) -> the name shown. Fixed list, never user input.
CATEGORY_MERGES: dict[str, str] = {
    "serum": "Serums",
    "mask": "Masks",
    "refund": "Product Refund",
    "waxingfor her": "Waxing For Her",
    "waxingfor him": "Waxing For Him",
    "piercingss": "Piercings",
}


def category_expression() -> str:
    """SQL for the cleaned category of a customer_transactions row."""
    cases = " ".join(f"WHEN '{source}' THEN '{name}'" for source, name in CATEGORY_MERGES.items())
    trimmed = "NULLIF(TRIM(item_category), '')"
    return f"IFNULL(CASE LOWER({trimmed}) {cases} ELSE {trimmed} END, '{NO_CATEGORY}')"
