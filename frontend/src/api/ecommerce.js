import { apiGet } from './client.js'

// Ecommerce channels page: one call per data source, so a slow source only holds up its own
// section. filters: { start_date, end_date }.

// Shopify online store: sessions, orders, sales, average order value, conversion rate.
export function getEcommerceStore(filters) {
  return apiGet('/ecommerce/store', filters)
}

// GA4: visits, orders and bookings per channel.
export function getEcommerceChannels(filters) {
  return apiGet('/ecommerce/channels', filters)
}

// GA4: booking widget steps and booking conversion rate.
export function getEcommerceBookings(filters) {
  return apiGet('/ecommerce/bookings', filters)
}

// BigQuery: Google Ads and Meta Ads spend.
export function getEcommerceAdSpend(filters) {
  return apiGet('/ecommerce/ad-spend', filters)
}
