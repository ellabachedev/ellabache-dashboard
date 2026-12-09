-- Survey answers in the chosen dates, newest first: date, score, group, comment and our reply.
-- No customer name or email (aggregate-first rule; comments only). Optional group and text search.
SELECT
  DATETIME(datecreated, 'Australia/Sydney') AS answered_at,
  rating AS score,
  CASE WHEN rating >= 9 THEN 'promoter' WHEN rating >= 7 THEN 'passive' ELSE 'detractor' END AS category,
  NULLIF(TRIM(body), '') AS comment,
  NULLIF(TRIM(reply), '') AS reply,
  COUNT(*) OVER () AS total_rows
FROM {table}
WHERE DATE(datecreated, 'Australia/Sydney') BETWEEN @start_date AND @end_date
  AND rating IS NOT NULL
  AND (@category = '' OR @category = CASE WHEN rating >= 9 THEN 'promoter' WHEN rating >= 7 THEN 'passive' ELSE 'detractor' END)
  AND (@search = '' OR CONTAINS_SUBSTR(body, @search))
ORDER BY datecreated DESC
LIMIT @limit OFFSET @offset
