-- Trends page: customers, new and returning customers per month and channel, from the sales data
-- (rebuilt 8 Dec 2026; owner's choice). Replaces retool_reporting.customer_counts_monthly, whose
-- "Shortcuts ERP" (salons) counted Shortcuts Enterprise only and missed the Shortcuts POS salons
-- (Nov 2026: 19,716 vs 22,724 with both).
-- Channels: online = Shopify; salons = Shortcuts Enterprise + Shortcuts POS; all = both.
--   Typeform rows (booking forms, not purchases) are left out.
-- Customers = distinct customer_identifier who bought in the channel that month.
-- New = their FIRST-EVER purchase in that channel was in that month (full history, so this scans
--   every row up to the end date: ~0.9 GB); "all" = first purchase anywhere = new to Ella Baché.
-- new_with_contact = the same for customers with email or phone (CLAUDE.md quirk 10).
-- Returning = customers - new (worked out in the service).
-- kind = 'month': whole months from window_start to end_date (the last one may be in progress);
-- kind = 'ly_to_date': the month a year before the month in progress, only up to the same day,
--   so a month in progress is compared with the same days last year.
-- (No curly-brace placeholders in comments: they get filled too.)
WITH base AS (
  SELECT
    customer_identifier AS cid,
    DATE(purchase_date) AS day,
    IF(data_source = 'Shopify', 'online', 'salons') AS channel,
    TRIM(IFNULL(customer_email_phone, '')) != '' AS has_contact
  FROM {table}
  -- Full history up to the end date: needed to find each customer's first purchase
  WHERE DATE(purchase_date) BETWEEN '2000-01-01' AND @end_date
    AND data_source IN ('Shopify', 'Shortcuts Enterprise', 'Shortcuts POS')
    AND customer_identifier IS NOT NULL
),
firsts AS (
  SELECT cid, channel, MIN(day) AS first_day FROM base GROUP BY cid, channel
  UNION ALL
  SELECT cid, 'all', MIN(day) FROM base GROUP BY cid
),
activity AS (
  -- One row per customer, month and channel (each customer also counts in "all")
  SELECT 'month' AS kind, DATE_TRUNC(day, MONTH) AS month, ch AS channel, cid,
    LOGICAL_OR(has_contact) AS has_contact
  FROM base, UNNEST([channel, 'all']) AS ch
  WHERE day BETWEEN @window_start AND @end_date
  GROUP BY month, channel, cid
  UNION ALL
  SELECT 'ly_to_date', @ly_month, ch, cid, LOGICAL_OR(has_contact)
  FROM base, UNNEST([channel, 'all']) AS ch
  WHERE day BETWEEN @ly_month AND @ly_end_date
  GROUP BY ch, cid
)
SELECT
  a.kind,
  a.month,
  a.channel,
  COUNT(*) AS customers,
  -- New: first-ever purchase in this channel falls in this month (and, for ly_to_date, by its end)
  COUNTIF(f.first_day BETWEEN a.month AND IF(a.kind = 'ly_to_date', @ly_end_date, LAST_DAY(a.month)))
    AS new_customers,
  COUNTIF(a.has_contact
          AND f.first_day BETWEEN a.month AND IF(a.kind = 'ly_to_date', @ly_end_date, LAST_DAY(a.month)))
    AS new_with_contact
FROM activity a
JOIN firsts f USING (cid, channel)
GROUP BY a.kind, a.month, a.channel
