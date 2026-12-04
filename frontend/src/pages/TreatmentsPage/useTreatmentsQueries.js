import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getAddOnRate, getNewCustomerTreatments } from '../../api/treatments.js'

// Data only the Treatments page needs (shared sales hooks: hooks/useSalesQueries.js).

export function useAddOnRate(filters) {
  return useQuery({
    queryKey: ['treatments', 'add-on-rate', filters],
    queryFn: () => getAddOnRate(filters),
    placeholderData: keepPreviousData,
  })
}

export function useNewCustomerTreatments(filters) {
  return useQuery({
    queryKey: ['treatments', 'new-customer-treatments', filters],
    queryFn: () => getNewCustomerTreatments(filters),
    placeholderData: keepPreviousData,
  })
}
