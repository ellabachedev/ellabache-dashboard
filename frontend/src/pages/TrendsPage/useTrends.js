import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getTrends } from '../../api/trends.js'

// Monthly trends for the chosen dates and filters (all channels in one answer; the page picks one).
export function useTrends(filters) {
  return useQuery({
    queryKey: ['trends', filters],
    queryFn: () => getTrends(filters),
    placeholderData: keepPreviousData,
  })
}
