import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  getEcommerceAdSpend,
  getEcommerceBookings,
  getEcommerceChannels,
  getEcommerceStore,
} from '../../api/ecommerce.js'

// One hook per section. keepPreviousData: the old numbers stay on screen while new dates load.
function useSection(name, fetcher, filters) {
  return useQuery({
    queryKey: ['ecommerce', name, filters],
    queryFn: () => fetcher(filters),
    placeholderData: keepPreviousData,
  })
}

export const useStore = (filters) => useSection('store', getEcommerceStore, filters)
export const useChannels = (filters) => useSection('channels', getEcommerceChannels, filters)
export const useBookings = (filters) => useSection('bookings', getEcommerceBookings, filters)
export const useAdSpend = (filters) => useSection('ad-spend', getEcommerceAdSpend, filters)
