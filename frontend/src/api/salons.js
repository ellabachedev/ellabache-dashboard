import { apiGet } from './client.js'

// Endpoints of the Salons Year on Year page.

export function getSalonsSummary(filters) {
  return apiGet('/salons/summary', filters)
}

export function getSalonsMonthly(filters) {
  return apiGet('/salons/monthly', filters)
}
