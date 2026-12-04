import { apiGet } from './client.js'

// Endpoints only the Treatments page has (shared sales endpoints: api/sales.js).

export function getAddOnRate(filters) {
  return apiGet('/treatments/add-on-rate', filters)
}

export function getNewCustomerTreatments(filters) {
  return apiGet('/treatments/new-customer-treatments', filters)
}
