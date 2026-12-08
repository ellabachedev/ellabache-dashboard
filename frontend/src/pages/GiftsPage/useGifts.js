import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getGifts } from '../../api/gifts.js'

// Data for the Gift products page: one answer holds the score cards, offers, products and days.
export function useGifts(filters) {
  return useQuery({
    queryKey: ['gifts', filters.start_date, filters.end_date, filters.gift_type],
    queryFn: () => getGifts(filters),
    placeholderData: keepPreviousData,
  })
}
