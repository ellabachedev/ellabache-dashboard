-- Online store (Shopify) sales, orders and customers per month, split into new and returning customers,
-- with and without gift cards. One scan of customer_transactions, Shopify rows only.
-- New / returning = customer_type, set upstream: "New Customer" on the day of the customer's first-ever
-- purchase with Ella Baché (any channel), "Returning Customer" after it (docs/metrics.md).
-- Scope = "Total sales" scope: is_revenue = 1, no account payments, no shipping.
-- bucket 'month'               = every month from @start to @end
-- bucket 'same_days_last_year' = the month in progress, same days one year earlier (empty when no
--                                month is in progress: then @ly_start > @ly_end)
WITH base AS (
  SELECT
    DATE(purchase_date) AS day,
    transaction_id,
    customer_identifier,
    customer_type,
    item_amount,
    is_gift_card = 'Is Gift Card' AS is_gift
  FROM {table}
  WHERE DATE(purchase_date) BETWEEN @start AND @end
    AND data_source = 'Shopify'
    AND is_revenue = 1
    AND IFNULL(LOWER(item_type), '') NOT IN ('account', 'shipping')
),
bucketed AS (
  SELECT 'month' AS bucket, DATE_TRUNC(day, MONTH) AS month,
    transaction_id, customer_identifier, customer_type, item_amount, is_gift
  FROM base
  UNION ALL
  SELECT 'same_days_last_year' AS bucket, DATE_TRUNC(day, MONTH) AS month,
    transaction_id, customer_identifier, customer_type, item_amount, is_gift
  FROM base
  WHERE day BETWEEN @ly_start AND @ly_end
)
SELECT
  bucket,
  month,
  -- Customers = distinct people; new customers = customers - returning (worked out in the service)
  COUNT(DISTINCT customer_identifier) AS customers,
  COUNT(DISTINCT IF(customer_type = 'Returning Customer', customer_identifier, NULL))
    AS returning_customers,
  COUNT(DISTINCT IF(NOT is_gift, customer_identifier, NULL)) AS customers_ex,
  COUNT(DISTINCT IF(NOT is_gift AND customer_type = 'Returning Customer', customer_identifier, NULL))
    AS returning_customers_ex,
  -- Orders = distinct receipts
  COUNT(DISTINCT IF(customer_type = 'New Customer', transaction_id, NULL)) AS new_orders,
  COUNT(DISTINCT IF(customer_type = 'Returning Customer', transaction_id, NULL)) AS returning_orders,
  COUNT(DISTINCT IF(NOT is_gift AND customer_type = 'New Customer', transaction_id, NULL))
    AS new_orders_ex,
  COUNT(DISTINCT IF(NOT is_gift AND customer_type = 'Returning Customer', transaction_id, NULL))
    AS returning_orders_ex,
  -- Sales = sum of item amounts
  SUM(IF(customer_type = 'New Customer', item_amount, 0)) AS new_sales,
  SUM(IF(customer_type = 'Returning Customer', item_amount, 0)) AS returning_sales,
  SUM(IF(NOT is_gift AND customer_type = 'New Customer', item_amount, 0)) AS new_sales_ex,
  SUM(IF(NOT is_gift AND customer_type = 'Returning Customer', item_amount, 0)) AS returning_sales_ex
FROM bucketed
GROUP BY bucket, month
