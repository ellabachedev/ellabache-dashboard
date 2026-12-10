// Plain-language explanations for the Ecommerce channels page (simple words + a small example).
// Wording only; keep in sync with docs/metrics.md.

export const STORE_HELP = {
  sessions: {
    term: 'Sessions',
    text: 'Sessions = visits to the online store by people (bots left out), counted by Shopify.',
    example: 'One person visiting on Monday and again on Friday = 2 sessions.',
    note: 'Same as Shopify admin. Google Analytics (Traffic & acquisition page) shows more visits for the same dates: it is a different tool with its own counting rules, and Shopify leaves out bots.',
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
    example: 'November 2026, Australia: 98,552 visits and 3,427 with an order → 3.48%.',
    note: 'With “All countries” it matches Shopify admin. The change is compared with last year (3.39% → 3.36% = −0.9%).',
  },
}

// Traffic & acquisition: why its visits differ from the Online store page's.
export const TRAFFIC_VISITS_HELP = {
  term: 'Website visits',
  text: 'Website visits = visits to ellabache.com.au counted by Google Analytics, on every page.',
  example:
    'The Online store page shows fewer visits for the same dates: Shopify counts them with its own tool and rules.',
  note: 'Shopify also leaves out more bots. Both are right for their own use; compare each with itself over time.',
}

// The Australia / All countries switch on the Online store page.
export const COUNTRY_HELP = {
  term: 'Visitors from',
  text: 'Australia = only visits from Australia. All countries = every visit, like Shopify admin.',
  example: 'Changes Sessions, Conversion rate, Visit to purchase and the monthly conversion rate.',
  note: 'Orders and sales always count every order. Jul–Sep 2026 had many bot visits from Singapore, so Australia gives the truer rate.',
}

export const BOOKING_HELP = {
  clicks: {
    term: 'Booking widget clicks',
    text: 'Booking widget clicks = clicks on Book now inside the Shortcuts booking widget.',
    example:
      'The drop-out chart starts higher (“All Book now clicks”): it also counts the Book now buttons on our own website pages.',
    note: 'Tracked since 15 June 2026. Website buttons are only tracked from 17 Sep 2026, so the rate uses widget clicks.',
  },
  bookings: {
    term: 'Online bookings',
    text: 'Online bookings = bookings completed on the website’s booking widget, seen by Google Analytics.',
    note: 'Google Analytics misses some bookings (iPhone privacy, cookie choice), so the true number is higher.',
  },
  conversion_rate: {
    term: 'Booking conversion rate',
    text: 'Booking conversion rate = online bookings ÷ booking widget clicks.',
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
  browsed: {
    term: 'Looked around',
    text: 'Looked around = visits that went past the first page (e.g. opened a product or a collection).',
    example: 'Someone opens the home page, then a serum page = looked around. Someone opens one page and leaves = not.',
    note: 'Shopify does not count product-page views on their own, so this uses its "bounces": visits − bounces.',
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
