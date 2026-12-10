-- Google Ads spend per campaign, for the Ads page's "Brand vs non-brand" section.
-- Same source and rounding as ad_spend.sql (each campaign-day rounded to cents). Campaigns are
-- NOT sorted into brand / non-brand / excluded here: that rule lives once in
-- services/paid_search.py (campaign_type), so sales and spend always use the same rule.
-- Returns two kinds of rows:
--   bucket = 'month'                 one row per month and campaign, @months_start to @current_end
--   bucket = 'current' / 'previous'  one row per campaign for the chosen dates / same dates last year
WITH campaign_days AS (
  SELECT
    PARSE_DATE('%Y/%m/%d', __hevo_report_date) AS day,
    name,
    IF(cost_micros > 0, ROUND(cost_micros / 1000000, 2), 0) AS spend
  FROM {google_table}
  -- __hevo_report_date is text 'YYYY/MM/DD', so the date filter compares text in that format
  WHERE __hevo_report_date BETWEEN FORMAT_DATE('%Y/%m/%d', LEAST(@months_start, @previous_start))
                               AND FORMAT_DATE('%Y/%m/%d', @current_end)
)
SELECT 'month' AS bucket, DATE_TRUNC(day, MONTH) AS month, name, ROUND(SUM(spend), 2) AS spend
FROM campaign_days
WHERE day BETWEEN @months_start AND @current_end
GROUP BY month, name
UNION ALL
SELECT 'current' AS bucket, NULL AS month, name, ROUND(SUM(spend), 2) AS spend
FROM campaign_days
WHERE day BETWEEN @current_start AND @current_end
GROUP BY name
UNION ALL
SELECT 'previous' AS bucket, NULL AS month, name, ROUND(SUM(spend), 2) AS spend
FROM campaign_days
WHERE day BETWEEN @previous_start AND @previous_end
GROUP BY name
