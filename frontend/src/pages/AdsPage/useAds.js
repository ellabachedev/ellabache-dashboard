import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  getEcommerceAdEfficiency,
  getEcommerceAdSpend,
  getEcommercePaidSearch,
  getAdCampaigns,
} from '../../api/ecommerce.js'

// One hook per section. keepPreviousData: the old numbers stay on screen while new dates load.
function useSection(name, fetcher, filters) {
  return useQuery({
    queryKey: ['ads', name, filters],
    queryFn: () => fetcher(filters),
    placeholderData: keepPreviousData,
  })
}

export const useAdSpend = (filters) => useSection('spend', getEcommerceAdSpend, filters)
export const useAdEfficiency = (filters) => useSection('efficiency', getEcommerceAdEfficiency, filters)
export const usePaidSearch = (filters) => useSection('paid-search', getEcommercePaidSearch, filters)

// Campaign table: the table settings (page, sort, search) are part of the cache key.
export const useAdCampaigns = (filters, table) =>
  useQuery({
    queryKey: ['ads', 'campaigns', filters, table],
    queryFn: () => getAdCampaigns(filters, table),
    placeholderData: keepPreviousData,
  })
