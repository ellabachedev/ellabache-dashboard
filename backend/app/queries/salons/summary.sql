-- Salons Year on Year page: customers per salon, this period and the same dates one year earlier,
-- in one scan: all salons, active / inactive salons, and each salon (aggregates only).
-- Rules reproduce retool_reporting.salons_data_yoy (the old Looker page's source) exactly
-- (docs/metrics.md; Oct 2026 All Salons: 22,925 customers, 20,314 returning, checked 4 Dec 2026):
--   salon sources only (Shortcuts Enterprise / POS), no other row filter (gift cards, prepayments
--   included); customers = distinct customer_identifier; returning = distinct customers with a
--   'Returning Customer' row; new = customers - returning (worked out in the service).
-- contact_* = the same counts for customers with email or phone only (CLAUDE.md quirk 10: people
-- without contact details get a new key almost every visit, so they look "new" each time).
-- The page filters (state, salon, active salon) arrive as parameters in the filters line.
-- (No curly-brace placeholders in comments: they get filled too.)
WITH base AS (
  SELECT
    IF(DATE(purchase_date) BETWEEN @current_start AND @current_end, 'current', 'previous') AS period,
    -- Salon sales with a blank salon name (Oct 2026: 620 customers); counted in the totals,
    -- shown last and in grey on the page
    IFNULL(NULLIF(TRIM(salon_name), ''), 'No salon recorded') AS salon,
    IFNULL(is_salon_active, 'Unknown') AS active,
    customer_identifier,
    customer_type = 'Returning Customer' AS is_returning,
    TRIM(IFNULL(customer_email_phone, '')) != '' AS has_contact
  FROM {table}
  WHERE (DATE(purchase_date) BETWEEN @current_start AND @current_end
         OR DATE(purchase_date) BETWEEN @previous_start AND @previous_end)
    AND data_source IN ('Shortcuts Enterprise', 'Shortcuts POS')
    {filters}
)
SELECT
  period,
  -- level: 'all' = every salon together, 'status' = active / inactive, 'salon' = one salon
  CASE
    WHEN GROUPING(active) = 1 THEN 'all'
    WHEN GROUPING(salon) = 1 THEN 'status'
    ELSE 'salon'
  END AS level,
  IF(GROUPING(salon) = 1, NULL, salon) AS salon_label,
  IF(GROUPING(active) = 1, NULL, active) AS active_label,
  COUNT(DISTINCT customer_identifier) AS customers,
  COUNT(DISTINCT IF(is_returning, customer_identifier, NULL)) AS returning_customers,
  COUNT(DISTINCT IF(has_contact, customer_identifier, NULL)) AS contact_customers,
  COUNT(DISTINCT IF(has_contact AND is_returning, customer_identifier, NULL)) AS contact_returning
FROM base
GROUP BY GROUPING SETS ((period), (period, active), (period, active, salon))
