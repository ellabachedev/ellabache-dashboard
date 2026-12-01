-- Sales page performance table: one row per item name (product or treatment).
-- Scope: the page section (Products or Treatments), same as its KPIs.
-- Revenue = SUM(item_amount); Orders = distinct transactions; Quantity = SUM(item_qty).
-- The sort order and the scope come from fixed whitelists in the app.
-- @search is an optional case-insensitive "contains" match on the item name ('' = no search).
WITH items AS (
  SELECT
    item_name,
    SUM(item_amount) AS revenue,
    COUNT(DISTINCT transaction_id) AS orders,
    SUM(item_qty) AS quantity
  FROM {table}
  WHERE ({section_scope})
    AND DATE(purchase_date) BETWEEN @start_date AND @end_date
    AND (@search = '' OR STRPOS(LOWER(item_name), LOWER(@search)) > 0)
    {filters}
  GROUP BY item_name
)
SELECT
  item_name,
  revenue,
  orders,
  quantity,
  COUNT(*) OVER () AS total_rows
FROM items
ORDER BY {order_by}
LIMIT @limit OFFSET @offset
