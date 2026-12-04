import { apiGet } from './client.js'

// Endpoints only the Products page has (shared sales endpoints: api/sales.js).

export function getProductChannelSplit(filters) {
  return apiGet('/products/channel-split', filters)
}

export function getGiftCardsSold(filters) {
  return apiGet('/products/gift-cards-sold', filters)
}

// Shopify gift cards per card value: not on the Products page since 4 Dec 2026, kept for page 9.
export function getProductGiftCards(filters) {
  return apiGet('/products/gift-cards', filters)
}
