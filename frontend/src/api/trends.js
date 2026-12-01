import { apiGet } from './client.js'

// Trends page: monthly customers / new / returning for all channels, salons and online.
// Months are ISO dates on the 1st, e.g. '2024-01-01'.
export function getTrends(startMonth, endMonth) {
  return apiGet('/trends/monthly', { start_month: startMonth, end_month: endMonth })
}
