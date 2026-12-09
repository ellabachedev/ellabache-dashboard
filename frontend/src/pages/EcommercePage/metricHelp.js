// Plain-language explanations for the Ecommerce channels page (simple words + a small example).
// Wording only; keep in sync with docs/metrics.md.

export const STORE_HELP = {
  sessions: {
    term: 'Sessions',
    text: 'Sessions = visits to the online store, counted by Shopify.',
    example: 'One person visiting on Monday and again on Friday = 2 sessions.',
    note: 'Shopify filters out bots its own way, so this differs from Google Analytics.',
  },
  orders: {
    term: 'Orders',
    text: 'Orders = orders placed on the online store, counted by Shopify (every order).',
  },
  total_sales: {
    term: 'Total sales',
    text: 'Total sales = Shopify’s “Total sales”: order value after discounts and returns, with shipping and tax.',
    note: 'The same figure as Shopify admin › Analytics.',
  },
  average_order_value: {
    term: 'Average order value',
    text: 'Average order value = Shopify’s own average spend per order.',
    note: 'Shopify works it out before shipping and tax, so it is lower than total sales ÷ orders.',
  },
  conversion_rate: {
    term: 'Conversion rate',
    text: 'Conversion rate = sessions that ended in an order ÷ all sessions.',
    example: '150,000 sessions and 3,660 with an order → 2.44%.',
    note: 'Change is in points: 2.91% last year and 2.44% now = −0.47 pts.',
  },
}

export const BOOKING_HELP = {
  clicks: {
    term: '“Book now” clicks',
    text: '“Book now” clicks = clicks on the Shortcuts booking widget’s Book now button.',
    note: 'Tracked since 15 June 2026.',
  },
  bookings: {
    term: 'Online bookings',
    text: 'Online bookings = bookings completed on the website’s booking widget, seen by Google Analytics.',
    note: 'Google Analytics misses some bookings (iPhone privacy, cookie choice), so the true number is higher.',
  },
  conversion_rate: {
    term: 'Booking conversion rate',
    text: 'Booking conversion rate = online bookings ÷ “Book now” clicks.',
    example: '797 bookings from 4,635 clicks → 17.2%.',
    note: 'Change is in points.',
  },
}

export const AD_HELP = {
  total: {
    term: 'Total ad spend',
    text: 'Total ad spend = Google Ads + Meta Ads spend in the dates.',
  },
  google: {
    term: 'Google Ads',
    text: 'Google Ads = spend on Google Ads campaigns, without store-location and college campaigns (as Looker).',
  },
  meta: {
    term: 'Meta Ads',
    text: 'Meta Ads = Facebook and Instagram ad spend of the “Ella Baché Brand” ad account (as Looker).',
    note: 'The college ad account is not included.',
  },
}
