-- Sales page "Sales by category / state / salon" charts in ONE scan of the table.
-- customer_transactions is not partitioned, so every query reads the full columns whatever the
-- dates; grouping all three ways at once (GROUPING SETS) costs one scan instead of three.
-- Scope: the page's list rows (LIST_SCOPES: products without gift cards sold, or treatments).
-- Label expressions and scope come from fixed whitelists in the app.
-- Per dimension: the top @max_top_n named groups, every "unknown" group (labels in brackets,
-- such as "(No category)"), the grand total and the number of named groups.
WITH base AS (
  SELECT
    {category} AS category,
    {state} AS state,
    {salon} AS salon,
    item_amount
  FROM {table}
  WHERE ({section_scope})
    AND DATE(purchase_date) BETWEEN @start_date AND @end_date
    {filters}
),
grouped AS (
  SELECT
    CASE
      WHEN GROUPING(category) = 0 THEN 'category'
      WHEN GROUPING(state) = 0 THEN 'state'
      ELSE 'salon'
    END AS dimension,
    CASE
      WHEN GROUPING(category) = 0 THEN category
      WHEN GROUPING(state) = 0 THEN state
      ELSE salon
    END AS label,
    SUM(item_amount) AS revenue
  FROM base
  GROUP BY GROUPING SETS ((category), (state), (salon))
),
ranked AS (
  SELECT
    dimension,
    label,
    revenue,
    STARTS_WITH(label, '(') AS is_unknown,
    SUM(revenue) OVER (PARTITION BY dimension) AS grand_total,
    COUNTIF(NOT STARTS_WITH(label, '(')) OVER (PARTITION BY dimension) AS group_count,
    ROW_NUMBER() OVER (
      PARTITION BY dimension, STARTS_WITH(label, '(') ORDER BY revenue DESC, label
    ) AS rank
  FROM grouped
)
SELECT dimension, label, revenue, is_unknown, grand_total, group_count
FROM ranked
WHERE is_unknown OR rank <= @max_top_n
ORDER BY dimension, is_unknown, revenue DESC, label
