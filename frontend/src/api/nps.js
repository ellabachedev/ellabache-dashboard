import { apiGet } from './client.js'

// NPS page: score for the dates and per month, vs last year. filters: { start_date, end_date }.
export function getNpsOverview(filters) {
  return apiGet('/nps/overview', filters)
}

// What people wrote (no names or emails). options: { category, search, limit, offset, sort_by, sort_dir }.
export function getNpsComments(filters, options) {
  return apiGet('/nps/comments', { ...filters, ...options })
}
