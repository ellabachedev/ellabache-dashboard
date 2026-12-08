import { apiGet } from './client.js'

// Endpoint of the Gift products page: the dates and the gift type filter (Bonus Mini / GWP).
export function getGifts(filters) {
  return apiGet('/gifts/summary', {
    start_date: filters.start_date,
    end_date: filters.end_date,
    gift_type: filters.gift_type,
  })
}
