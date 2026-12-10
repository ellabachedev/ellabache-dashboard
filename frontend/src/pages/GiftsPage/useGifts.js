import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { getGiftOffers, getGifts } from '../../api/gifts.js'

// Data for the Gift products page: one answer holds the score cards, products and days.
export function useGifts(filters) {
  return useQuery({
    queryKey: ['gifts', filters.start_date, filters.end_date, filters.gift_type],
    queryFn: () => getGifts(filters),
    placeholderData: keepPreviousData,
  })
}

// The Gift offers table, 10 offers at a time. An "infinite query" keeps the pages already loaded
// and fetchNextPage() asks the API for the next 10 (offset 10, then 20 …) when "Load more" is clicked.
export function useGiftOffers(filters, view) {
  return useInfiniteQuery({
    queryKey: ['gift-offers', filters.start_date, filters.end_date, filters.gift_type, view],
    queryFn: ({ pageParam }) => getGiftOffers(filters, view, pageParam),
    initialPageParam: 0,
    // The API says where the next page starts (null on the last page = no more to load)
    getNextPageParam: (lastPage) => lastPage.next_offset ?? undefined,
    placeholderData: keepPreviousData,
  })
}
