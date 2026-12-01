-- Sales page "Revenue by ..." charts: section revenue grouped by one dimension.
-- Scope: the page section (Products or Treatments), same as its KPIs.
-- The grouping column (label) and the scope come from fixed whitelists in the app.
-- Returns the top @top_n groups plus the grand total, so the app can add an "Others" bar.
WITH grouped AS (
  SELECT
    {dimension} AS label,
    SUM(item_amount) AS revenue
  FROM {table}
  WHERE ({section_scope})
    AND DATE(purchase_date) BETWEEN @start_date AND @end_date
    {filters}
  GROUP BY label
)
SELECT
  label,
  revenue,
  SUM(revenue) OVER () AS grand_total,
  COUNT(*) OVER () AS group_count
FROM grouped
ORDER BY revenue DESC, label
LIMIT @top_n
