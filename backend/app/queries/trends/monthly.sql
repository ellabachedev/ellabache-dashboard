-- Trends page: customers, new and returning customers per month and channel, from the sales data
-- (rebuilt 8 Dec 2026; any dates + Salon / Data source filters since 9 Dec 2026, owner's choice).
-- Replaces retool_reporting.customer_counts_monthly, whose "Shortcuts ERP" (salons) counted
-- Shortcuts Enterprise only and missed the Shortcuts POS salons (Nov 2026: 19,716 vs 22,726).
-- Channels: online = Shopify; salons = Shortcuts Enterprise + Shortcuts POS; all = both.
--   Typeform rows (booking forms, not purchases) are left out.
-- Periods (since 10 Dec 2026, owner): two grains in one scan.
--   Totals (month NULL) = the chosen dates ('current') vs the same dates last year ('previous'):
--     the score cards.
--   Months = the chart window (the last 13 months up to the end date) vs the same dates last year;
--     each month is cut to the window, so the month in progress is compared with the same days.
--   The two windows overlap, so each row is matched to every period it falls in.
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
  WHERE DATE(purchase_date) BETWEEN '2000-01-01' AND GREATEST(@current_end, @chart_end)
    AND data_source IN ('Shopify', 'Shortcuts Enterprise', 'Shortcuts POS')
    AND customer_identifier IS NOT NULL
),
firsts AS (
  SELECT cid, channel, MIN(day) AS first_day FROM base GROUP BY cid, channel
  UNION ALL
  SELECT cid, 'all', MIN(day) FROM base GROUP BY cid
),
activity AS (
  -- One row per period, grain, month, channel and customer (each customer also counts in "all")
  SELECT
    p.period,
    IF(p.by_month, DATE_TRUNC(day, MONTH), NULL) AS month,
    p.period_start,
    p.period_end,
    ch AS channel,
    cid,
    LOGICAL_OR(has_contact) AS has_contact
  FROM base,
    UNNEST([channel, 'all']) AS ch,
    UNNEST([
      STRUCT('current' AS period, FALSE AS by_month, @current_start AS period_start, @current_end AS period_end),
      ('previous', FALSE, @previous_start, @previous_end),
      ('current', TRUE, @chart_start, @chart_end),
      ('previous', TRUE, @chart_previous_start, @chart_previous_end)
    ]) AS p
  WHERE day BETWEEN p.period_start AND p.period_end
    {filters}
  GROUP BY period, month, period_start, period_end, channel, cid
),
counted AS (
  SELECT
    a.*,
    -- New: the first purchase falls in this month's (or the whole period's) chosen days
    f.first_day BETWEEN GREATEST(IFNULL(a.month, a.period_start), a.period_start)
                    AND LEAST(IFNULL(LAST_DAY(a.month), a.period_end), a.period_end)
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
-- month NULL = the whole chosen period (score cards)
GROUP BY period, month, channel
