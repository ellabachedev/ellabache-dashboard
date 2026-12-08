-- Gift products page: all Shopify orders per Sydney day, this period and the same dates one year
-- earlier, so gift orders can be compared with orders without a gift (aggregates only).
-- Same order rules as gifts/gift_lines.sql: order value = total_price, each order once, test
-- orders and deleted rows left out, cancelled orders kept.
-- (No curly-brace placeholders in comments: they get filled too.)
SELECT
  IF(DATE(created_at, 'Australia/Sydney') BETWEEN @current_start AND @current_end,
     'current', 'previous') AS period,
  DATE(created_at, 'Australia/Sydney') AS day,
  COUNT(DISTINCT id) AS orders,
  SUM(total_price) AS sales
FROM {orders}
WHERE (DATE(created_at, 'Australia/Sydney') BETWEEN @current_start AND @current_end
       OR DATE(created_at, 'Australia/Sydney') BETWEEN @previous_start AND @previous_end)
  AND NOT IFNULL(test, FALSE)
  AND NOT IFNULL(__hevo__marked_deleted, FALSE)
GROUP BY period, day
