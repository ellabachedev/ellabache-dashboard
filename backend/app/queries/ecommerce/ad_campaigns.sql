-- Spend and the platform's own sales per ad campaign, Google Ads and Meta Ads, for the chosen
-- dates (period = 'current') and the same dates last year ('previous'). Loaded daily by Hevo from
-- the Google Ads and Meta APIs.
--   spend           Google: each campaign-day rounded to cents (same as ad_spend.sql); Meta: spend.
--   platform_sales  What the platform itself counts as sales from its ads:
--                   Google Ads "conversions value"; Meta "website purchases value" (Meta's default:
--                   7 days after a click + 1 day after only seeing an ad). Both count generously.
--   names           Every name the campaign had in the dates (campaigns get renamed), newest first.
-- Which campaigns count (no salon / college ads) is decided in services/ad_campaigns.py, like the
-- brand split; the Meta account rule is the same as ad_spend.sql.
WITH google AS (
  SELECT
    PARSE_DATE('%Y/%m/%d', __hevo_report_date) AS day,
    'google' AS platform,
    CAST(id AS STRING) AS campaign_id,
    name,
    IF(cost_micros > 0, ROUND(cost_micros / 1000000, 2), 0) AS spend,
    COALESCE(conversions_value, 0) AS platform_sales
  FROM {google_table}
  -- __hevo_report_date is text 'YYYY/MM/DD', so the date filter compares text in that format
  WHERE __hevo_report_date BETWEEN FORMAT_DATE('%Y/%m/%d', @previous_start)
                               AND FORMAT_DATE('%Y/%m/%d', @current_end)
),
meta AS (
  SELECT
    CAST(date_start AS DATE) AS day,
    'meta' AS platform,
    CAST(campaign_id AS STRING) AS campaign_id,
    campaign_name AS name,
    CAST(spend AS FLOAT64) AS spend,
    COALESCE(SAFE_CAST(action_values_onsite_web_purchase AS FLOAT64), 0) AS platform_sales
  FROM {meta_table}
  WHERE CAST(date_start AS DATE) BETWEEN @previous_start AND @current_end
    AND (account_id = 473269746572764 OR account_name = 'Ella Baché Brand')
),
all_days AS (
  SELECT * FROM google
  UNION ALL
  SELECT * FROM meta
),
-- Each period on its own, so overlapping dates (ranges near a year) still count in both
periods AS (
  SELECT 'current' AS period, * FROM all_days WHERE day BETWEEN @current_start AND @current_end
  UNION ALL
  SELECT 'previous' AS period, * FROM all_days WHERE day BETWEEN @previous_start AND @previous_end
)
SELECT
  period,
  platform,
  campaign_id,
  ARRAY_AGG(name ORDER BY day DESC LIMIT 1)[OFFSET(0)] AS name,
  ARRAY_AGG(DISTINCT name) AS names,
  ROUND(SUM(spend), 2) AS spend,
  ROUND(SUM(platform_sales), 2) AS platform_sales
FROM periods
GROUP BY period, platform, campaign_id
