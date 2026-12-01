import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getProductGiftCards } from '../../api/products.js'

// Data only the Products page needs (shared sales hooks: hooks/useSalesQueries.js).

export function useProductGiftCards(filters) {
  return useQuery({
    queryKey: ['products', 'gift-cards', filters],
    queryFn: () => getProductGiftCards(filters),
    placeholderData: keepPreviousData,
  })
}
