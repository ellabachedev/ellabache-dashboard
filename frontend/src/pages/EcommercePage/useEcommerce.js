import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  getEcommerceBookings,
  getEcommerceBookingTrends,
  getEcommerceChannels,
  getEcommerceCustomerTypes,
  getEcommerceFunnel,
  getEcommerceMonthly,
  getEcommerceStore,
  getTrafficSessions,
} from '../../api/ecommerce.js'

// One hook per section. keepPreviousData: the old numbers stay on screen while new dates load.
function useSection(name, fetcher, filters) {
  return useQuery({
    queryKey: ['ecommerce', name, filters],
    queryFn: () => fetcher(filters),
    placeholderData: keepPreviousData,
  })
}

export const useFunnel = (filters) => useSection('funnel', getEcommerceFunnel, filters)
export const useStore = (filters) => useSection('store', getEcommerceStore, filters)
export const useChannels = (filters) => useSection('channels', getEcommerceChannels, filters)
export const useBookings = (filters) => useSection('bookings', getEcommerceBookings, filters)
export const useMonthly = (filters) => useSection('monthly', getEcommerceMonthly, filters)
export const useCustomerTypes = (filters) => useSection('customer-types', getEcommerceCustomerTypes, filters)
export const useBookingTrends = (filters) => useSection('booking-trends', getEcommerceBookingTrends, filters)
export const useTrafficSessions = (filters) => useSection('traffic-sessions', getTrafficSessions, filters)
