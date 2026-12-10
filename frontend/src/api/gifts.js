import { apiGet } from './client.js'

// Endpoint of the Gift products page: the dates and the gift type filter (Bonus Mini / GWP).
export function getGifts(filters) {
  return apiGet('/gifts/summary', {
    start_date: filters.start_date,
    end_date: filters.end_date,
    gift_type: filters.gift_type,
  })
}

// One page of the Gift offers table: view = dates / live / all; offset 10 = rows 11-20.
export function getGiftOffers(filters, view, offset) {
  return apiGet('/gifts/offers', {
    start_date: filters.start_date,
    end_date: filters.end_date,
    gift_type: filters.gift_type,
    view,
    offset,
    limit: 10,
  })
}
