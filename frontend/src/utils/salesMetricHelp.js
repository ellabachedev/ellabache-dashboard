// Plain-language explanations shared by the sales pages (Products, Treatments).
// Wording only: the real formulas live in the backend SQL. Keep in sync with docs/metrics.md.
// Each entry: term (the label shown on the card), text (what it counts), example, note (caveat).

// Customer figures read the same in every KPI section; only the scope words change.
// bought: what they bought ("anything" / "a product" / "a treatment"); onlyNote: extra words for spend.
export function customerHelp({ bought, onlyNote }) {
  return {
    customers: {
      term: 'Unique customers',
      text: `How many different people bought ${bought} in this period. Each person is counted once, however often they came back.`,
      example: 'Anna visits 3 times in November → 1 unique customer.',
    },
    new_customers: {
      term: 'First-time customers',
      text: 'People whose very first purchase with Ella Baché (online or in any salon) happened in this period.',
      example: 'First visit on 3 Oct and back again on 20 Oct → counted as a repeat customer, not first-time.',
      note: 'Salon customers with no email or phone can’t be matched, so they may be counted as first-time more than once.',
    },
    returning_customers: {
      term: 'Repeat customers',
      text: 'People who had bought from Ella Baché before (online or in a salon), or came back again within this period.',
      example: 'Unique customers = first-time customers + repeat customers.',
    },
    new_customer_revenue: {
      term: 'Spend by first-time customers',
      text: `Money spent by first-time customers on the day of their first purchase${onlyNote}.`,
    },
    returning_customer_revenue: {
      term: 'Spend by repeat customers',
      text: `Money spent by people who had bought before${onlyNote}.`,
    },
  }
}

export const aovHelp = (term, per) => ({
  term,
  text: `The average amount spent per ${per}: sales ÷ number of ${per}s.`,
  example: '$10,000 from 100 orders = $100 per order.',
})

// "National > Total" reads the same on every sales page.
export const TOTAL_HELP = {
  revenue: {
    term: 'Total sales',
    text: 'All money from real sales in salons and online: treatments, products and online gift cards.',
    note: 'Leaves out gift cards sold in salons, account payments and shipping.',
  },
  aov: aovHelp('Average spend per order', 'order'),
  transactions: {
    term: 'Orders',
    text: 'How many separate sales there were: one salon receipt or one online order each.',
    example: 'A facial and a cream paid together = 1 order.',
  },
  ...customerHelp({ bought: 'anything', onlyNote: '' }),
}
