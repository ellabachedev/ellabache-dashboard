import { apiGet } from './client.js'

// Endpoints every sales page has. `page` is the API section: 'products' or 'treatments'.
// `filters` is the object from useFilters().

export function getSalesKpis(page, filters) {
  return apiGet(`/${page}/kpis`, filters)
}

// table: { limit, offset, sortBy, sortDir, search }
export function getSalesItems(page, filters, table) {
  return apiGet(`/${page}/items`, {
    ...filters,
    limit: table.limit,
    offset: table.offset,
    sort_by: table.sortBy,
    sort_dir: table.sortDir,
    search: table.search,
  })
}

export function getSalesBreakdown(page, filters, by, topN = 10) {
  return apiGet(`/${page}/breakdown`, { ...filters, by, top_n: topN })
}

export function getFilterOptions() {
  return apiGet('/filters/options')
}

// Sales per month: the last 13 months up to the end date, vs the same months last year.
export function getSalesMonthly(page, filters) {
  return apiGet(`/${page}/monthly`, filters)
}
