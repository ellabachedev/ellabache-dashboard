-- Salons Year on Year page chart: customers per calendar month of the chart window (the last 13
-- months up to the page's end date, since 10 Dec 2026), for all chosen
-- salons together and for active / inactive salons, plus the same dates one year earlier (the
-- service pairs each month with the same month a year before). Same rules as salons/summary.sql
-- (salon sources, distinct customers, returning = 'Returning Customer' rows, new = customers -
-- returning). Full months match the "All Salons" / "All Active Salons" / "All Inactive Salons"
-- rows of retool_reporting.salons_data_yoy (the old Looker page's three charts). A month still in
-- progress (or cut by the chosen dates) is compared with the same days last year, not the full month.
-- A person who visits 2 salons in a month counts once.
-- (No curly-brace placeholders in comments: they get filled too.)
WITH base AS (
  SELECT
    p.period,
    DATE_TRUNC(DATE(purchase_date), MONTH) AS month,
    IFNULL(is_salon_active, 'Unknown') AS active,
    customer_identifier,
    customer_type = 'Returning Customer' AS is_returning
  FROM {table},
    -- The 13-month window and the same dates last year overlap, so a row can be in both
    UNNEST([
      STRUCT('current' AS period, @current_start AS period_start, @current_end AS period_end),
      ('previous', @previous_start, @previous_end)
    ]) AS p
  WHERE DATE(purchase_date) BETWEEN p.period_start AND p.period_end
    -- Plain date filter too, so BigQuery prunes the scan to the two windows
    AND DATE(purchase_date) BETWEEN @previous_start AND @current_end
    AND data_source IN ('Shortcuts Enterprise', 'Shortcuts POS')
    {filters}
)
SELECT
  period,
  month,
  -- NULL group = all chosen salons together; otherwise 'Yes' (active) / 'No' (inactive)
  IF(GROUPING(active) = 1, NULL, active) AS active_group,
  COUNT(DISTINCT customer_identifier) AS customers,
  COUNT(DISTINCT IF(is_returning, customer_identifier, NULL)) AS returning_customers
FROM base
GROUP BY GROUPING SETS ((period, month), (period, month, active))
ORDER BY month
