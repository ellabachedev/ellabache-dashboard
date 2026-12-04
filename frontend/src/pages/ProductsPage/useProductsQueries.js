import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getGiftCardsSold, getProductChannelSplit } from '../../api/products.js'

// Data only the Products page needs (shared sales hooks: hooks/useSalesQueries.js).

export function useProductChannelSplit(filters) {
  return useQuery({
    queryKey: ['products', 'channel-split', filters],
    queryFn: () => getProductChannelSplit(filters),
    placeholderData: keepPreviousData,
  })
}

export function useGiftCardsSold(filters) {
  return useQuery({
    queryKey: ['products', 'gift-cards-sold', filters],
    queryFn: () => getGiftCardsSold(filters),
    placeholderData: keepPreviousData,
  })
}
