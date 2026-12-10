"""Products items table and revenue breakdowns."""

from datetime import date

import pytest

from app.services.filters import SalesFilters
from app.services.sales_breakdown import get_breakdown
from app.services.sales_table import get_items_table

NOV_2026 = SalesFilters(start_date=date(2026, 11, 1), end_date=date(2026, 11, 24))


def test_items_table_rows_and_paging(fake_bq):
    fake_bq.responses["products_items_table"] = [
        {
            "item_name": "Gift Certificate",
            "revenue": 87488.96,
            "orders": 620,
            "quantity": 662,
            "total_rows": 1203,
        },
        {
            "item_name": "Rejuvenating Skin Collection Xmas 2026",
            "revenue": 40232.04,
            "orders": 289,
            "quantity": 278,
            "total_rows": 1203,
        },
    ]
    table = get_items_table(NOV_2026, limit=2, offset=0)

    assert table.total_rows == 1203
    assert table.rows[1].revenue == pytest.approx(40232.04)
    params = fake_bq.calls_for("products_items_table")[0]["params"]
    assert (params["limit"], params["offset"]) == (2, 0)


def test_empty_items_table(fake_bq):
    fake_bq.responses["products_items_table"] = []
    table = get_items_table(NOV_2026)
    assert table.rows == []
    assert table.total_rows == 0


def test_breakdown_adds_others_bar(fake_bq):
    fake_bq.responses["products_breakdown_all"] = [
        {
            "dimension": "state",
            "label": "NSW",
            "revenue": 600.0,
            "grand_total": 1000.0,
            "group_count": 5,
            "is_unknown": False,
        },
        {
            "dimension": "state",
            "label": "QLD",
            "revenue": 300.0,
            "grand_total": 1000.0,
            "group_count": 5,
            "is_unknown": False,
        },
    ]
    result = get_breakdown(NOV_2026, "state", top_n=2)

    assert [bar.label for bar in result.bars] == ["NSW", "QLD", "Others"]
    assert result.bars[2].revenue == pytest.approx(100.0)
    assert result.bars[0].share == pytest.approx(0.6)


def test_breakdown_without_leftovers_has_no_others(fake_bq):
    fake_bq.responses["products_breakdown_all"] = [
        {
            "dimension": "salon",
            "label": "Bondi",
            "revenue": 50.0,
            "grand_total": 50.0,
            "group_count": 1,
            "is_unknown": False,
        },
    ]
    result = get_breakdown(NOV_2026, "salon")
    assert [bar.label for bar in result.bars] == ["Bondi"]


def test_breakdown_dimension_comes_from_whitelist(fake_bq):
    fake_bq.responses["products_breakdown_all"] = []
    get_breakdown(NOV_2026, "category")
    sql = fake_bq.calls_for("products_breakdown_all")[0]["sql"]
    assert "WHEN 'serum' THEN 'Serums'" in sql
    assert "'(No category)') AS category" in sql
    assert "GROUPING SETS" in sql
    # Gift cards sold are left out of the product lists (they have their own panel).
    assert "is_gift_card = 'Not Gift Card'" in sql


def test_breakdown_lists_unknown_groups_last(fake_bq):
    total = 1000.0
    fake_bq.responses["products_breakdown_all"] = [
        {
            "dimension": "category",
            "label": "Serums",
            "revenue": 300.0,
            "grand_total": total,
            "group_count": 3,
            "is_unknown": False,
        },
        {
            "dimension": "category",
            "label": "Masks",
            "revenue": 100.0,
            "grand_total": total,
            "group_count": 3,
            "is_unknown": False,
        },
        {
            "dimension": "category",
            "label": "(No category)",
            "revenue": 500.0,
            "grand_total": total,
            "group_count": 3,
            "is_unknown": True,
        },
    ]
    result = get_breakdown(NOV_2026, "category", top_n=2)

    assert [bar.label for bar in result.bars] == ["Serums", "Masks", "Others", "(No category)"]
    assert result.bars[2].revenue == pytest.approx(100.0)


def test_category_state_and_salon_share_one_query(fake_bq):
    fake_bq.responses["products_breakdown_all"] = []
    for dimension in ("category", "state", "salon"):
        get_breakdown(NOV_2026, dimension)
    assert len(fake_bq.calls_for("products_breakdown_all")) == 1


def test_monthly_sales_cover_13_months_with_last_year(fake_bq):
    from datetime import date

    from app.services.sales_monthly import get_sales_monthly

    fake_bq.responses["products_monthly"] = [
        {"period": "current", "month": date(2026, 11, 1), "revenue": 1200.0},
        {"period": "previous", "month": date(2025, 11, 1), "revenue": 1000.0},
    ]
    result = get_sales_monthly(NOV_2026, "products")

    assert len(result.months) == 13
    assert result.months[0].month == date(2025, 11, 1)
    november = result.months[-1]
    assert november.month == date(2026, 11, 1)
    assert november.revenue.value == 1200.0
    assert november.revenue.previous == 1000.0
    sql = fake_bq.calls_for("products_monthly")[0]["sql"]
    assert "item_type = 'Product'" in sql
