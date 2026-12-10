// Plain-language explanations for the Ecommerce channels page (simple words + a small example).
// Wording only; keep in sync with docs/metrics.md.

export const STORE_HELP = {
  sessions: {
    term: 'Sessions',
    text: 'Sessions = visits to the online store by people (bots left out), counted by Shopify.',
    example: 'One person visiting on Monday and again on Friday = 2 sessions.',
    note: 'Same as Shopify admin’s reports. Shopify only spots bots from late 2025, so older months include some.',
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
    text: 'Conversion rate = visits that ended in an order ÷ all visits (bots left out).',
    example: '102,903 visits and 3,458 with an order → 3.36%.',
    note: 'The same number and change as Shopify admin: 3.39% last year and 3.36% now = −0.9%.',
  },
}

export const BOOKING_HELP = {
  clicks: {
    term: '“Book now” clicks',
    text: '“Book now” clicks = clicks on the Shortcuts booking widget’s Book now button.',
    note: 'Tracked since 15 June 2026. The chart below also adds the website’s own Book now buttons, like Looker.',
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

// New vs returning customers (online store, BigQuery).
export const CUSTOMER_TYPE_HELP = {
  new_customers: {
    term: 'New customers',
    text: 'New customers = people whose first-ever Ella Baché purchase was online this month.',
    example: 'Sarah buys a serum online on 3 Nov, her first purchase anywhere = 1 new customer.',
    note: 'Someone who first bought in a salon and now buys online counts as returning.',
  },
  returning_customers: {
    term: 'Returning customers',
    text: 'Returning customers = people who bought online this month and had bought before (online or in a salon).',
    note: 'Someone who first bought and came back in the same month counts as returning.',
  },
  new_sales: {
    term: 'New customer sales',
    text: 'New customer sales = online item sales on a customer’s first purchase day.',
    note: 'Without shipping, like Total sales on the Product sales page.',
  },
  returning_sales: {
    term: 'Returning customer sales',
    text: 'Returning customer sales = online item sales from customers who had bought before.',
  },
  new_aov: {
    term: 'New customer order value',
    text: 'New customer order value = new customer sales ÷ their orders.',
    example: '$118,855 from 791 orders = $150.',
  },
  returning_aov: {
    term: 'Returning customer order value',
    text: 'Returning customer order value = returning customer sales ÷ their orders.',
  },
  gift: {
    term: 'Without gift cards',
    text: 'Without gift cards = gift card lines left out of sales, orders and customers.',
    example: 'Someone who only bought a gift card is not counted.',
  },
}

// Visit to purchase steps (Shopify, visits by people, bots left out)
export const FUNNEL_HELP = {
  visits: {
    term: 'Visited the store',
    text: 'Visits = every visit to the online store by a person (bots left out).',
    example: 'One person visiting on Monday and again on Friday = 2 visits.',
  },
  cart: {
    term: 'Added to cart',
    text: 'Added to cart = visits where at least one product went into the cart.',
  },
  checkout: {
    term: 'Started checkout',
    text: 'Started checkout = visits that opened the checkout page (address and payment).',
  },
  purchase: {
    term: 'Bought',
    text: 'Bought = visits that finished checkout with an order. Bought ÷ visits = the conversion rate.',
    note: 'Counted in visits, so it can differ a little from the number of orders.',
  },
}
