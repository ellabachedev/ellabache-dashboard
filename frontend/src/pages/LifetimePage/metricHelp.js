// Plain-language explanations for the Lifetime value page (simple words + a small example).
// Wording only; keep in sync with docs/metrics.md. Each customer is counted once.

export const LIFETIME_HELP = {
  customers: {
    term: 'Customers',
    text: 'Customers = people with an email or phone who bought something in these dates.',
    example: 'Anna has 3 salon visits in November → 1 customer.',
    note: 'Walk-ins without contact details are left out: we cannot follow them over time.',
  },
  avg_value: {
    term: 'Average customer value',
    text: 'Average customer value = everything these customers have ever spent ÷ number of customers.',
    example: 'Anna spent $300 and Ben $100 → ($300 + $100) ÷ 2 = $200.',
    note: 'Counts all channels. For a past period, only spend up to the end of that period.',
  },
  median_value: {
    term: 'Typical customer value (median)',
    text: 'Typical customer value = the spend of the customer in the middle: half spent less, half spent more.',
    example: 'Spends of $50, $120 and $2,000 → typical value $120.',
    note: 'A few big spenders pull the average up, so the typical value is lower.',
  },
  orders_per_customer: {
    term: 'Orders per customer',
    text: 'Orders per customer = all their orders ever ÷ number of customers.',
    example: 'Anna has 5 orders and Ben 1 → 6 ÷ 2 = 3.0.',
    note: 'One order = one salon visit or one Shopify order.',
  },
  avg_order_value: {
    term: 'Average order value',
    text: 'Average order value = sales ÷ orders.',
    example: '$1,000 from 10 orders → $100.',
    note: 'For the dates cards: sales and orders in these dates only.',
  },
  lifespan_years: {
    term: 'Customer lifespan',
    text: 'Customer lifespan = time from a customer’s first purchase to their last, averaged over customers.',
    example: 'First visit Jan 2023, last visit Jan 2025 → 2 years.',
    note: 'Someone who bought once has a lifespan of 0.',
  },
  one_order_share: {
    term: 'Bought only once',
    text: 'Bought only once = share of customers with just one order so far.',
    example: '42 of 100 customers have one order → 42%.',
  },
}
