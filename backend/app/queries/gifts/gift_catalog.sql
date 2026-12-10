-- Gift product names and photos by SKU, from the manual gift list (140 rows, ~30 KB).
-- A small reference table with no dates, so no date filter: it names the gifts of BOGOS offers
-- that were not given in the chosen dates.
SELECT
  sku,
  ANY_VALUE(product_title) AS title,
  ANY_VALUE(image_url) AS image_url
FROM {gift_products}
WHERE sku IS NOT NULL
GROUP BY sku
