import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getTrends } from '../../api/trends.js'

// Monthly trends for a range of months (all channels in one answer; the page picks one channel).
export function useTrends(startMonth, endMonth) {
  return useQuery({
    queryKey: ['trends', startMonth, endMonth],
    queryFn: () => getTrends(startMonth, endMonth),
    placeholderData: keepPreviousData,
  })
}
