-- Salons vs Shopify (online) for one scope of rows, this period and the same dates one year
-- earlier (aggregates only, no customer details). Used by the Products page panels
-- "Product sales by channel" and "Gift cards sold".
-- The scope line is filled in by the app from a fixed whitelist (CHANNEL_SPLIT_SCOPES in
-- app/services/sales_channel_split.py); user values are always @parameters.
-- Channel: data_source Shopify = online; Shortcuts Enterprise / POS = salons.
-- Sales = SUM(item_amount); Orders = distinct transactions.
SELECT
  IF(DATE(purchase_date) BETWEEN @current_start AND @current_end, 'current', 'previous') AS period,
  IF(data_source = 'Shopify', 'online', 'salons') AS channel,
  SUM(item_amount) AS revenue,
  COUNT(DISTINCT transaction_id) AS orders
FROM {table}
WHERE (DATE(purchase_date) BETWEEN @current_start AND @current_end
       OR DATE(purchase_date) BETWEEN @previous_start AND @previous_end)
  AND ({scope})
  {filters}
GROUP BY period, channel
