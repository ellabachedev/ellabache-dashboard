import { apiGet } from './client.js'

// Endpoints only the Products page has (shared sales endpoints: api/sales.js).

export function getProductGiftCards(filters) {
  return apiGet('/products/gift-cards', filters)
}
