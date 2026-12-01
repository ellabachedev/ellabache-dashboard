-- Trends page: customers, new and returning customers per month and channel, with last year's
-- values for the same month. Source: retool_reporting.customer_counts_monthly (built upstream; the
-- old report's Trends page reads the same table). Tiny table (~740 rows), always month-filtered.
-- Channels (source): 'Online', 'Shortcuts ERP' (salons), 'Online and Shortcuts ERP' (all).
-- "New" here = first purchase in that channel (verified for Online, Oct 2026: 528); see docs/metrics.md.
SELECT
  purchase_year_month AS month,
  source,
  customer_count,
  new_customer_count,
  returning_customer_count,
  ly_customer_count,
  ly_new_customer_count,
  ly_returning_customer_count
FROM {table}
WHERE purchase_year_month BETWEEN @start_month AND @end_month
ORDER BY month, source
