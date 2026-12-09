import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getLifetimeActive, getLifetimeAll } from '../../api/lifetime.js'

// All customers ever: one answer for everyone, so it never depends on the filters.
export function useLifetimeAll() {
  return useQuery({ queryKey: ['lifetime', 'all'], queryFn: getLifetimeAll })
}

// Customers who bought in the chosen dates (the filter bar decides who).
export function useLifetimeActive(filters) {
  return useQuery({
    queryKey: ['lifetime', 'active', filters],
    queryFn: () => getLifetimeActive(filters),
    placeholderData: keepPreviousData,
  })
}
