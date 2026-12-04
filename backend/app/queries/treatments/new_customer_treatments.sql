-- Treatments page "First treatments of new customers": which treatments new customers had on
-- their first-ever visit (aggregates only, no customer details).
-- New customer row = customer_type = 'New Customer' (purchase date = first purchase date, across
-- all channels; see docs/metrics.md).
-- With email/phone only (customer_email_phone not blank): customers without contact details get a
-- new key almost every visit, so most of them look "new" (CLAUDE.md quirk 10).
-- Customers = distinct customer_identifier. One customer can have several treatments on the first
-- visit, so the treatments' counts add up to more than the total.
-- Verified in BigQuery 4 Dec 2026, Oct 2026: 1,444 new customers with contact had a treatment;
-- Spray Tan 126, Advanced Skin Diagnosis - Complimentary (15mins) 108, Our Signature Experience
-- Facial 84.
WITH firsts AS (
  SELECT DISTINCT customer_identifier, item_name
  FROM {table}
  WHERE DATE(purchase_date) BETWEEN @start_date AND @end_date
    AND customer_type = 'New Customer'
    AND item_type = 'Service' AND is_revenue = 1
    AND TRIM(IFNULL(customer_email_phone, '')) != ''
    {filters}
)
SELECT
  item_name,
  COUNT(*) AS customers,
  -- The same total on every row: all new customers with contact who had a treatment
  (SELECT COUNT(DISTINCT customer_identifier) FROM firsts) AS total_customers
FROM firsts
GROUP BY item_name
ORDER BY customers DESC, item_name
LIMIT @top_n
