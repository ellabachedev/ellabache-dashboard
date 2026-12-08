-- Gift products page: every gift line on a Shopify order, this period and the same dates one
-- year earlier (order-level rows stay in the backend; the API returns aggregates only).
-- Gift line = a Shopify order line priced $0 (BOGOS adds gifts as "🎁 … (100% off)" at $0).
--   Checked Nov 2026: all 3,364 lines of the manual gift list are $0 and no other line is.
-- Gift type and image: the manual list raw.gift_products (Sample -> Bonus Mini, GWP), else the title
--   ("GWP" -> GWP; "Sample" / "Bonus" / "Mini" -> Bonus Mini), else Unclassified.
-- Order value = Shopify total_price (what the customer paid, incl. shipping and GST), each order
--   once. Days are Sydney days. Test orders and deleted rows are left out; cancelled orders are
--   kept (as on the old Looker page).
-- (No curly-brace placeholders in comments: they get filled too.)
WITH gift_list AS (
  -- One type per SKU (the list has one SKU twice)
  SELECT sku, ANY_VALUE(gift_type) AS listed_type, ANY_VALUE(image_url) AS image_url
  FROM {gift_products}
  GROUP BY sku
)
SELECT
  IF(DATE(o.created_at, 'Australia/Sydney') BETWEEN @current_start AND @current_end,
     'current', 'previous') AS period,
  DATE(o.created_at, 'Australia/Sydney') AS day,
  CAST(li.order_id AS STRING) AS order_id,
  o.total_price AS order_value,
  li.sku,
  -- Title without the gift emoji and "(100% off)"; "Ã¨" is a broken "è" in the source data
  REPLACE(
    TRIM(REGEXP_REPLACE(REGEXP_REPLACE(li.title, r'^[^A-Za-z0-9]+', ''), r'\s*\(100% off\)', '')),
    'Ã¨', 'è'
  ) AS title,
  CASE
    WHEN g.listed_type = 'Sample' THEN 'Bonus Mini'
    WHEN g.listed_type = 'GWP' THEN 'GWP'
    WHEN REGEXP_CONTAINS(LOWER(li.title), r'\bgwp\b') THEN 'GWP'
    WHEN REGEXP_CONTAINS(LOWER(li.title), r'\b(sample|bonus|mini)\b') THEN 'Bonus Mini'
    ELSE 'Unclassified'
  END AS gift_type,
  -- Product image from the gift list (public Shopify CDN link); NULL for gifts not in the list
  g.image_url,
  li.quantity
FROM {line_items} li
JOIN {orders} o ON li.order_id = o.id
LEFT JOIN gift_list g ON li.sku = g.sku
WHERE (DATE(o.created_at, 'Australia/Sydney') BETWEEN @current_start AND @current_end
       OR DATE(o.created_at, 'Australia/Sydney') BETWEEN @previous_start AND @previous_end)
  AND li.price = 0
  AND li.quantity > 0
  AND NOT IFNULL(o.test, FALSE)
  AND NOT IFNULL(o.__hevo__marked_deleted, FALSE)
  AND NOT IFNULL(li.__hevo__marked_deleted, FALSE)
