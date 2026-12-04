-- Treatments page "Product add-on rate": of the salon visits with a treatment, how many also
-- included a retail product. This period and the same dates one year earlier, overall and per
-- treatment category (aggregates only, no customer details).
-- Treatment visit = distinct transaction_id with item_type = 'Service' AND is_revenue = 1
--   (same rows as the "Completed bookings" card).
-- With a retail product = the same transaction has item_type = 'Product' AND
--   is_gift_card = 'Not Gift Card' (a gift card is not a retail add-on).
-- Add-on rate = visits with a retail product / treatment visits (worked out in the service).
-- Verified in BigQuery 4 Dec 2026: Oct 2026 = 3,002 / 23,921 = 12.55%; Oct 2025 = 3,298 / 26,295.
-- The page filters apply to the treatment rows; the product check uses the same filters except
-- the treatment category, or a category filter would hide every product row and the rate would
-- always be 0. (No curly-brace placeholders in comments: they get filled too.)
WITH visit_products AS (
  SELECT
    transaction_id,
    LOGICAL_OR(item_type = 'Product' AND is_gift_card = 'Not Gift Card') AS has_product
  FROM {table}
  WHERE (DATE(purchase_date) BETWEEN @current_start AND @current_end
         OR DATE(purchase_date) BETWEEN @previous_start AND @previous_end)
    {visit_filters}
  GROUP BY transaction_id
),
treatment_visits AS (
  SELECT DISTINCT
    IF(DATE(purchase_date) BETWEEN @current_start AND @current_end, 'current', 'previous') AS period,
    transaction_id,
    {category} AS category
  FROM {table}
  WHERE (DATE(purchase_date) BETWEEN @current_start AND @current_end
         OR DATE(purchase_date) BETWEEN @previous_start AND @previous_end)
    AND item_type = 'Service' AND is_revenue = 1
    {filters}
)
SELECT
  period,
  -- NULL category_label = the row for all treatment visits of the period
  -- (a different name from the grouped column, or BigQuery reads the GROUP BY as this expression)
  IF(GROUPING(category) = 1, NULL, category) AS category_label,
  COUNT(DISTINCT transaction_id) AS visits,
  COUNT(DISTINCT IF(has_product, transaction_id, NULL)) AS visits_with_product
FROM treatment_visits
JOIN visit_products USING (transaction_id)
GROUP BY GROUPING SETS ((period), (period, category))
