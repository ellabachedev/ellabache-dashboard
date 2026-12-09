-- Lifetime value of every customer who ever bought, from the Single View (one row per customer).
-- Value = total_order_value = all of the customer's sales rows added up (all channels, all time).
-- Orders = total_orders = distinct transactions. Customers with no purchase are left out.
-- Three kinds of row: 'summary' (one), 'band' (customers by total spend), 'group' (where they buy).
WITH buyers AS (
  SELECT
    total_order_value AS value,
    total_orders AS orders,
    DATE_DIFF(DATE(timestamp_of_last_order), DATE(timestamp_of_first_order), DAY) AS lifespan_days,
    IFNULL(shopify_order_value, 0) AS shopify_value,
    IFNULL(shortcuts_ent_order_value, 0) + IFNULL(shortcuts_pos_order_value, 0) AS salon_value
  FROM {table}
  WHERE total_orders > 0
    AND DATE(timestamp_of_first_order) <= @today
)
SELECT
  'summary' AS kind,
  'all' AS key,
  COUNT(*) AS customers,
  SUM(value) AS total_value,
  SUM(orders) AS total_orders,
  APPROX_QUANTILES(value, 1000)[OFFSET(500)] AS median_value,
  AVG(lifespan_days) / 365.25 AS lifespan_years,
  COUNTIF(orders = 1) AS one_order_customers
FROM buyers
UNION ALL
-- Spend bands: 0 = under $100, 1 = $100–249, 2 = $250–499, 3 = $500–999, 4 = $1,000–2,499,
-- 5 = $2,500–4,999, 6 = $5,000 or more
SELECT
  'band',
  CAST(CASE
    WHEN value < 100 THEN 0 WHEN value < 250 THEN 1 WHEN value < 500 THEN 2
    WHEN value < 1000 THEN 3 WHEN value < 2500 THEN 4 WHEN value < 5000 THEN 5 ELSE 6
  END AS STRING),
  COUNT(*), SUM(value), SUM(orders), NULL, NULL, NULL
FROM buyers
GROUP BY 2
UNION ALL
-- Where they buy: salons only, Shopify only, both (customers with $0 spend fall in none)
SELECT
  'group',
  CASE
    WHEN shopify_value > 0 AND salon_value > 0 THEN 'both'
    WHEN shopify_value > 0 THEN 'shopify'
    WHEN salon_value > 0 THEN 'salons'
    ELSE 'none'
  END,
  COUNT(*), SUM(value), SUM(orders), NULL, AVG(lifespan_days) / 365.25, NULL
FROM buyers
GROUP BY 2
