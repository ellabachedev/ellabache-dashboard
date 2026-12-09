import { apiGet } from './client.js'

// Lifetime value page: every customer who ever bought (all time; not affected by the filters).
export function getLifetimeAll() {
  return apiGet('/lifetime/all')
}

// Lifetime value of the customers who bought in the chosen dates, vs the same dates last year.
// filters: { start_date, end_date, salon: [...], state: [...], data_source: [...] }.
export function getLifetimeActive(filters) {
  return apiGet('/lifetime/active', filters)
}
