-- Lifetime value of the customers who bought in the chosen dates (current) and the same dates last
-- year (previous). Each customer counted once.
-- Who is "active": bought in the dates (Shopify, Shortcuts Enterprise, Shortcuts POS), has an email or
-- phone (walk-ins have no lasting customer record), shipping lines left out; the page filters
-- (salon, state, data source) choose who is active.
-- Their history: every purchase up to the period end in any channel (shipping left out), so
-- the value never includes purchases made after the period.
WITH base AS (
  SELECT
    customer_identifier,
    DATE(purchase_date) AS day,
    transaction_id,
    item_amount,
    salon_name,
    state_of_transaction,
    data_source
  FROM {table}
  WHERE DATE(purchase_date) <= @current_end
    AND data_source IN ('Shopify', 'Shortcuts Enterprise', 'Shortcuts POS')
    AND item_type != 'Shipping'
    AND customer_identifier IS NOT NULL
    AND customer_email_phone IS NOT NULL
),
periods AS (
  SELECT 'current' AS period, @current_start AS period_start, @current_end AS period_end
  UNION ALL
  SELECT 'previous', @previous_start, @previous_end
),
-- Active customers, plus sales and orders inside the dates (for average order value)
active AS (
  SELECT
    p.period,
    p.period_end,
    b.customer_identifier,
    SUM(b.item_amount) AS period_sales,
    COUNT(DISTINCT b.transaction_id) AS period_orders
  FROM base AS b
  JOIN periods AS p ON b.day BETWEEN p.period_start AND p.period_end
  WHERE TRUE {filters}
  GROUP BY p.period, p.period_end, b.customer_identifier
),
-- Each active customer's history up to the period end (all channels)
history AS (
  SELECT
    a.period,
    a.customer_identifier,
    ANY_VALUE(a.period_sales) AS period_sales,
    ANY_VALUE(a.period_orders) AS period_orders,
    SUM(b.item_amount) AS value_to_date,
    COUNT(DISTINCT b.transaction_id) AS orders_to_date,
    DATE_DIFF(MAX(b.day), MIN(b.day), DAY) AS lifespan_days
  FROM active AS a
  JOIN base AS b
    ON b.customer_identifier = a.customer_identifier
    AND b.day <= a.period_end
  GROUP BY a.period, a.customer_identifier
)
SELECT
  period,
  COUNT(*) AS customers,
  SUM(period_sales) AS period_sales,
  SUM(period_orders) AS period_orders,
  -- Average customer value = all their purchases to the period end ÷ customers
  AVG(value_to_date) AS avg_value,
  APPROX_QUANTILES(value_to_date, 1000)[OFFSET(500)] AS median_value,
  -- Orders per customer = their distinct transactions to the period end ÷ customers
  AVG(orders_to_date) AS orders_per_customer,
  -- Lifespan = years from first to last purchase, per customer
  AVG(lifespan_days) / 365.25 AS lifespan_years,
  -- Bought only once = whole history to the period end is one order
  COUNTIF(orders_to_date = 1) AS one_order_customers
FROM history
GROUP BY period
