import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getNpsComments, getNpsOverview } from '../../api/nps.js'

// NPS for the chosen dates, per month and in total.
export function useNpsOverview(filters) {
  return useQuery({
    queryKey: ['nps', 'overview', filters],
    queryFn: () => getNpsOverview(filters),
    placeholderData: keepPreviousData,
  })
}

// One page of comments for the chosen dates, group and search.
export function useNpsComments(filters, options) {
  return useQuery({
    queryKey: ['nps', 'comments', filters, options],
    queryFn: () => getNpsComments(filters, options),
    placeholderData: keepPreviousData,
  })
}
