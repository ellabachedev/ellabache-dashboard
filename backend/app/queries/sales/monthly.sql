-- Sales page "Sales per month" chart: the section's sales (same rows as its KPI card, see
-- SECTION_SCOPES) per calendar month of the chart window (the last 13 months up to the page's
-- end date), plus the same dates one year earlier; the service pairs each month with the same
-- month a year before. A month in progress is compared with the same days last year.
-- Sales = SUM(item_amount). Aggregates only.
-- (No curly-brace placeholders in comments: they get filled too.)
SELECT
  p.period,
  DATE_TRUNC(DATE(purchase_date), MONTH) AS month,
  SUM(item_amount) AS revenue
FROM {table},
  -- The 13-month window and the same dates last year overlap, so a row can be in both
  UNNEST([
    STRUCT('current' AS period, @current_start AS period_start, @current_end AS period_end),
    ('previous', @previous_start, @previous_end)
  ]) AS p
WHERE DATE(purchase_date) BETWEEN p.period_start AND p.period_end
  -- Plain date filter too, so BigQuery prunes the scan to the two windows
  AND DATE(purchase_date) BETWEEN @previous_start AND @current_end
  AND ({section_scope})
  {filters}
GROUP BY period, month
ORDER BY month
