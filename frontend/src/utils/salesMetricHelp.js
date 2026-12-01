// Plain-language explanations shared by the sales pages (Products, Treatments).
// Wording only: the real formulas live in the backend SQL. Keep in sync with docs/metrics.md.
// Each entry: term (the label), text (what it shows), example (optional), note (optional caveat).

// Customer figures read the same in every KPI section; only the scope words change.
// bought: what they bought ("something" / "a product"); onlyNote: extra words for revenue.
export function customerHelp({ bought, onlyNote }) {
  return {
    customers: {
      term: 'Customers',
      text: `Different people who bought ${bought}. Someone who buys 3 times counts once.`,
    },
    new_customers: {
      term: 'New customers',
      text: 'People whose first-ever purchase with Ella Baché (online or in a salon) was in this period.',
      example: 'First visit on 3 Oct and back again on 20 Oct → counted as returning, not new.',
      note: 'Salon customers with no email or phone can’t be matched, so they may count as new more than once.',
    },
    returning_customers: {
      term: 'Returning customers',
      text: 'People who had bought from Ella Baché before (online or in a salon), or bought more than once in this period.',
    },
    new_customer_revenue: {
      term: 'New customer revenue',
      text: `Money spent by new customers on the day of their first-ever purchase${onlyNote}.`,
    },
    returning_customer_revenue: {
      term: 'Returning customer revenue',
      text: `Money spent by people who had bought before${onlyNote}.`,
    },
  }
}

export const aovHelp = (what) => ({
  term: 'Average order value',
  text: `Average spend per ${what}: revenue ÷ transactions.`,
  example: '$10,000 from 100 transactions = $100.',
})

// "National > Total" reads the same on every sales page.
export const TOTAL_HELP = {
  revenue: {
    term: 'Total revenue',
    text: 'All money from real sales in salons and online: treatments, products and online gift cards.',
    note: 'Leaves out gift cards sold in salons, account payments and shipping.',
  },
  aov: aovHelp('transaction'),
  transactions: {
    term: 'Transactions',
    text: 'Separate sales: one salon receipt or one online order. An order with 3 items counts once.',
  },
  ...customerHelp({ bought: 'something', onlyNote: '' }),
}
