import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  getEcommerceAdEfficiency,
  getEcommerceAdSpend,
  getEcommercePaidSearch,
  getAdCampaigns,
} from '../../api/ecommerce.js'

// One hook per section. keepPreviousData: the old numbers stay on screen while new dates load.
// enabled = false: don't load it yet (its tab isn't open).
function useSection(name, fetcher, filters, enabled = true) {
  return useQuery({
    queryKey: ['ads', name, filters],
    queryFn: () => fetcher(filters),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export const useAdSpend = (filters) => useSection('spend', getEcommerceAdSpend, filters)
export const useAdEfficiency = (filters, enabled) =>
  useSection('efficiency', getEcommerceAdEfficiency, filters, enabled)
export const usePaidSearch = (filters, enabled) =>
  useSection('paid-search', getEcommercePaidSearch, filters, enabled)

// Campaign table: the table settings (page, sort, search) are part of the cache key.
export const useAdCampaigns = (filters, table) =>
  useQuery({
    queryKey: ['ads', 'campaigns', filters, table],
    queryFn: () => getAdCampaigns(filters, table),
    placeholderData: keepPreviousData,
  })
