-- Trends page: customers, new and returning customers per month and channel, from the sales data
-- (rebuilt 8 Dec 2026; any dates + Salon / Data source filters since 9 Dec 2026, owner's choice).
-- Replaces retool_reporting.customer_counts_monthly, whose "Shortcuts ERP" (salons) counted
-- Shortcuts Enterprise only and missed the Shortcuts POS salons (Nov 2026: 19,716 vs 22,726).
-- Channels: online = Shopify; salons = Shortcuts Enterprise + Shortcuts POS; all = both.
--   Typeform rows (booking forms, not purchases) are left out.
-- Periods: 'current' = the chosen dates, 'previous' = the same dates one year earlier; each month is
--   cut to the dates, so a month only partly chosen (or in progress) is compared with the same days.
-- Customers = distinct customer_identifier who bought in the channel that month, in the chosen
--   salons / data sources (the filters only decide WHO is counted).
-- New = their FIRST-EVER purchase in that channel (any salon, any system: the filters do not apply
--   here) falls in that month's chosen days. Full history, so this scans every row up to the end
--   date (~0.9 GB). "all" = first purchase anywhere = new to Ella Bache.
-- new_with_contact = the same for customers with email or phone (CLAUDE.md quirk 10).
-- Returning = customers - new (worked out in the service).
-- (No curly-brace placeholders in comments: they get filled too.)
WITH base AS (
  SELECT
    customer_identifier AS cid,
    DATE(purchase_date) AS day,
    IF(data_source = 'Shopify', 'online', 'salons') AS channel,
    salon_name,
    data_source,
    TRIM(IFNULL(customer_email_phone, '')) != '' AS has_contact
  FROM {table}
  -- Full history up to the end date: needed to find each customer's first purchase
  WHERE DATE(purchase_date) BETWEEN '2000-01-01' AND @current_end
    AND data_source IN ('Shopify', 'Shortcuts Enterprise', 'Shortcuts POS')
    AND customer_identifier IS NOT NULL
),
firsts AS (
  SELECT cid, channel, MIN(day) AS first_day FROM base GROUP BY cid, channel
  UNION ALL
  SELECT cid, 'all', MIN(day) FROM base GROUP BY cid
),
activity AS (
  -- One row per period, month, channel and customer (each customer also counts in "all")
  SELECT
    IF(day BETWEEN @current_start AND @current_end, 'current', 'previous') AS period,
    DATE_TRUNC(day, MONTH) AS month,
    ch AS channel,
    cid,
    LOGICAL_OR(has_contact) AS has_contact
  FROM base, UNNEST([channel, 'all']) AS ch
  WHERE (day BETWEEN @current_start AND @current_end
         OR day BETWEEN @previous_start AND @previous_end)
    {filters}
  GROUP BY period, month, channel, cid
),
counted AS (
  SELECT
    a.*,
    -- New: the first purchase falls in this month's chosen days
    f.first_day BETWEEN GREATEST(a.month, IF(a.period = 'current', @current_start, @previous_start))
                    AND LEAST(LAST_DAY(a.month), IF(a.period = 'current', @current_end, @previous_end))
      AS is_new
  FROM activity a
  JOIN firsts f USING (cid, channel)
)
SELECT
  period,
  month,
  channel,
  COUNT(*) AS customers,
  COUNTIF(is_new) AS new_customers,
  COUNTIF(is_new AND has_contact) AS new_with_contact
FROM counted
GROUP BY period, month, channel
