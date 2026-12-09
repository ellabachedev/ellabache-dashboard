import { apiGet } from './client.js'

// Trends page: monthly customers / new / returning for all channels, salons and Shopify.
// filters: { start_date, end_date, salon: [...], data_source: [...] } (same shape as the filter bar).
export function getTrends(filters) {
  return apiGet('/trends/monthly', filters)
}
