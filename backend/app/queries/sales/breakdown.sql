-- Sales page "Sales by ..." charts: section revenue grouped by one dimension.
-- Scope: the page's list rows (LIST_SCOPES: products without gift cards sold, or treatments).
-- The grouping column (label) and the scope come from fixed whitelists in the app.
-- Returns the top @top_n named groups, every "unknown" group (labels in brackets, such as
-- "(No category)"), and the grand total, so the app can add "Others" and list unknowns last.
WITH grouped AS (
  SELECT
    {dimension} AS label,
    SUM(item_amount) AS revenue
  FROM {table}
  WHERE ({section_scope})
    AND DATE(purchase_date) BETWEEN @start_date AND @end_date
    {filters}
  GROUP BY label
),
ranked AS (
  SELECT
    label,
    revenue,
    STARTS_WITH(label, '(') AS is_unknown,
    SUM(revenue) OVER () AS grand_total,
    COUNTIF(NOT STARTS_WITH(label, '(')) OVER () AS group_count,
    ROW_NUMBER() OVER (PARTITION BY STARTS_WITH(label, '(') ORDER BY revenue DESC, label) AS rank
  FROM grouped
)
SELECT label, revenue, is_unknown, grand_total, group_count
FROM ranked
WHERE is_unknown OR rank <= @top_n
ORDER BY is_unknown, revenue DESC, label
