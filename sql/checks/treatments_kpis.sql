-- Check: Treatments page "National > Treatments" KPIs straight from the source table.
-- Scope: item_type = 'Service' AND is_revenue = 1 (drops $0 Typeform booking-form rows).
-- Verified 27 Nov 2026 for 1–23 Nov 2026: revenue $1,368,621.46 · visits 16,937 · customers 14,984
-- · returning 13,977 (new = 1,007) · new customer revenue $95,472.54 · returning $1,273,148.92.
-- Looker (screenshot 24 Nov 2026): $1.37M · 16,941 bookings · 15K customers · 1K new.
SELECT
  SUM(item_amount) AS treatment_revenue,
  COUNT(DISTINCT transaction_id) AS treatment_visits,
  COUNT(DISTINCT customer_identifier) AS customers,
  COUNT(DISTINCT IF(customer_type = 'Returning Customer', customer_identifier, NULL)) AS returning_customers,
  SUM(IF(customer_type = 'New Customer', item_amount, 0)) AS new_customer_revenue,
  SUM(IF(customer_type = 'Returning Customer', item_amount, 0)) AS returning_customer_revenue
FROM `ellabache-singleview.retool_reporting.customer_transactions`
WHERE item_type = 'Service' AND is_revenue = 1
  AND DATE(purchase_date) BETWEEN '2026-11-01' AND '2026-11-23'
