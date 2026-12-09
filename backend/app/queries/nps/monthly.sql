-- NPS per month from the individual survey answers (Stamped, raw.stamped_nps_comment), for the
-- chosen dates (current) and the same dates last year (previous). Months in Sydney time.
-- Promoter = score 9-10, passive = 7-8, detractor = 0-6.
-- NPS = (promoters − detractors) ÷ answers × 100, worked out in the service.
WITH answers AS (
  SELECT DATE(datecreated, 'Australia/Sydney') AS day, rating
  FROM {table}
  WHERE DATE(datecreated) BETWEEN DATE_SUB(@previous_start, INTERVAL 1 DAY)
      AND DATE_ADD(@current_end, INTERVAL 1 DAY)
    AND rating IS NOT NULL
),
-- Long date ranges overlap last year's, so an answer can count in both periods
periods AS (
  SELECT 'current' AS period, @current_start AS period_start, @current_end AS period_end
  UNION ALL
  SELECT 'previous', @previous_start, @previous_end
)
SELECT
  p.period,
  DATE_TRUNC(a.day, MONTH) AS month,
  COUNT(*) AS responses,
  COUNTIF(a.rating >= 9) AS promoters,
  COUNTIF(a.rating BETWEEN 7 AND 8) AS passives,
  COUNTIF(a.rating <= 6) AS detractors
FROM answers AS a
JOIN periods AS p ON a.day BETWEEN p.period_start AND p.period_end
GROUP BY p.period, month
