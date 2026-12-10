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

// What the ad spend brought back: sales per $1 of ads, ad spend per order, Google / Meta return.
export function getEcommerceAdEfficiency(filters) {
  return apiGet('/ecommerce/ad-efficiency', filters)
}

// Shopify: revenue, orders, average order value and conversion per month, three years.
export function getEcommerceMonthly(filters) {
  return apiGet('/ecommerce/monthly', filters)
}

// BigQuery (Shopify orders): new vs returning customers per month, with and without gift cards.
export function getEcommerceCustomerTypes(filters) {
  return apiGet('/ecommerce/customer-types', filters)
}

// Google Analytics: Book now clicks, bookings and booking rate per month, and by channel.
export function getEcommerceBookingTrends(filters) {
  return apiGet('/ecommerce/booking-trends', filters)
}

// GA4: website visits from Australia per month, the end date's year and the two before.
export function getTrafficSessions(filters) {
  return apiGet('/ecommerce/traffic-sessions', filters)
}

// Shopify: visit-to-purchase steps (visits, looked around, cart, checkout, bought).
// device: 'all', 'mobile', 'desktop' or 'tablet'.
export function getEcommerceFunnel(filters, device = 'all') {
  return apiGet('/ecommerce/funnel', { ...filters, device })
}

// Shopify: funnel findings, step rates per month, and splits by device / source / landing page.
export function getEcommerceFunnelDetails(filters) {
  return apiGet('/ecommerce/funnel-details', filters)
}

// GA4 + BigQuery: Google Ads brand vs non-brand search sales, spend and return per $1.
export function getEcommercePaidSearch(filters) {
  return apiGet('/ecommerce/paid-search', filters)
}

// BigQuery + GA4: one row per Google Ads / Meta Ads campaign. table: { limit, offset, sortBy, sortDir, search }
export function getAdCampaigns(filters, table) {
  return apiGet('/ecommerce/ad-campaigns', {
    ...filters,
    limit: table.limit,
    offset: table.offset,
    sort_by: table.sortBy,
    sort_dir: table.sortDir,
    search: table.search || undefined,
    platform: table.platform,
  })
}
