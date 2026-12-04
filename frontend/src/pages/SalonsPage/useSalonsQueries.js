import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getSalonsMonthly, getSalonsSummary } from '../../api/salons.js'

// Data for the Salons Year on Year page.

export function useSalonsSummary(filters) {
  return useQuery({
    queryKey: ['salons', 'summary', filters],
    queryFn: () => getSalonsSummary(filters),
    placeholderData: keepPreviousData,
  })
}

export function useSalonsMonthly(filters) {
  return useQuery({
    queryKey: ['salons', 'monthly', filters],
    queryFn: () => getSalonsMonthly(filters),
    placeholderData: keepPreviousData,
  })
}
