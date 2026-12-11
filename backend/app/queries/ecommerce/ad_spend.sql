-- Ad spend per month and platform, for the chosen dates and the same dates last year (score
-- cards), plus the monthly chart: @months_start to the end date ('chart') and the same months
-- last year, stopped at the same day ('chart_last_year').
-- Both tables are loaded daily by Hevo. Rules copied from Looker's retool_reporting.channel_costs:
--   Google Ads spend = cost of campaigns whose name has neither "store location" nor "college",
--                      each campaign-day rounded to cents (matches Looker month by month).
--   Salon local ads  = Google Ads "Store Location" campaigns (one local search ad per salon), shown
--                      on their own (owner, 11 Dec 2026), not in the total or the returns.
--                      "College" campaigns stay out completely.
--   Meta Ads spend   = spend of the "Ella Baché Brand" ad account only.
-- Note: Looker's Google Ads column read raw.campaign__custom0, which stopped in March 2026;
-- raw.google_ads_campaign_all_fields has the same numbers and is still updated.
WITH google AS (
  SELECT
    PARSE_DATE('%Y/%m/%d', __hevo_report_date) AS day,
    IF(LOWER(name) LIKE '%store location%', 'salon_local', 'google') AS platform,
    IF(cost_micros > 0, ROUND(cost_micros / 1000000, 2), 0) AS spend
  FROM {google_table}
  -- __hevo_report_date is text 'YYYY/MM/DD', so the date filter compares text in that format
  WHERE __hevo_report_date BETWEEN FORMAT_DATE('%Y/%m/%d', LEAST(@previous_start, @months_last_year_start))
                               AND FORMAT_DATE('%Y/%m/%d', @current_end)
    AND LOWER(name) NOT LIKE '%college%'
),
meta AS (
  SELECT
    CAST(date_start AS DATE) AS day,
    'meta' AS platform,
    CAST(spend AS FLOAT64) AS spend
  FROM {meta_table}
  WHERE CAST(date_start AS DATE) BETWEEN LEAST(@previous_start, @months_last_year_start)
                                     AND @current_end
    AND (account_id = 473269746572764 OR account_name = 'Ella Baché Brand')
),
all_spend AS (
  SELECT day, platform, spend FROM google
  UNION ALL
  SELECT day, platform, spend FROM meta
),
-- Each period is summed on its own, so a range longer than a year (where this year's and last
-- year's dates overlap) still counts every day in both periods.
periods AS (
  SELECT 'current' AS period, day, platform, spend FROM all_spend
  WHERE day BETWEEN @current_start AND @current_end
  UNION ALL
  SELECT 'previous' AS period, day, platform, spend FROM all_spend
  WHERE day BETWEEN @previous_start AND @previous_end
  UNION ALL
  SELECT 'chart' AS period, day, platform, spend FROM all_spend
  WHERE day BETWEEN @months_start AND @current_end
  UNION ALL
  SELECT 'chart_last_year' AS period, day, platform, spend FROM all_spend
  WHERE day BETWEEN @months_last_year_start AND @previous_end
)
SELECT
  period,
  platform,
  DATE_TRUNC(day, MONTH) AS month,
  ROUND(SUM(spend), 2) AS spend
FROM periods
GROUP BY period, platform, month
