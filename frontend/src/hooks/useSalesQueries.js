import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getFilterOptions, getSalesBreakdown, getSalesItems, getSalesKpis, getSalesMonthly } from '../api/sales.js'

// Each hook asks TanStack Query for one piece of data. The "queryKey" includes the page and every
// filter, so changing a filter fetches new data while identical requests come from the browser cache.
// keepPreviousData: keep showing the old numbers while new ones load (no flashing).
// `page` is the API section: 'products' or 'treatments'.

export function useFilterOptions() {
  return useQuery({ queryKey: ['filter-options'], queryFn: getFilterOptions, staleTime: Infinity })
}

export function useSalesKpis(page, filters) {
  return useQuery({
    queryKey: [page, 'kpis', filters],
    queryFn: () => getSalesKpis(page, filters),
    placeholderData: keepPreviousData,
  })
}

// table: { limit, offset, sortBy, sortDir, search }
export function useSalesItems(page, filters, table) {
  return useQuery({
    queryKey: [page, 'items', filters, table],
    queryFn: () => getSalesItems(page, filters, table),
    placeholderData: keepPreviousData,
  })
}

export function useSalesBreakdown(page, filters, by, topN) {
  return useQuery({
    queryKey: [page, 'breakdown', filters, by, topN],
    queryFn: () => getSalesBreakdown(page, filters, by, topN),
    placeholderData: keepPreviousData,
  })
}

export function useSalesMonthly(page, filters) {
  return useQuery({
    queryKey: [page, 'monthly', filters],
    queryFn: () => getSalesMonthly(page, filters),
    placeholderData: keepPreviousData,
  })
}
