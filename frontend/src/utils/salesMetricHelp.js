// Plain-language explanations shared by the sales pages (Products, Treatments).
// Wording only: the real formulas live in the backend SQL. Keep in sync with docs/metrics.md.
// Each entry: term (the label shown on the card), text (one short "Name = …" line, owner's choice
// 4 Dec 2026), example, note (caveat). Keep each part to one line.

// Customer figures read the same in every KPI section; only the scope words change.
// bought: what they bought ("anything" / "a product" / "a treatment"); onlyNote: extra words for spend.
export function customerHelp({ bought, onlyNote }) {
  return {
    customers: {
      term: 'Total customers',
      text: `Total customers = different people who bought ${bought}.`,
      example: 'Anna visits 3 times → 1 customer.',
    },
    new_customers: {
      term: 'New customers',
      text: 'New customers = people whose first-ever Ella Baché purchase is in this period.',
      note: 'Salon customers with no email or phone may be counted more than once.',
    },
    returning_customers: {
      term: 'Returning customers',
      text: 'Returning customers = total customers − new customers.',
    },
    new_customer_revenue: {
      term: 'New customer sales',
      text: `New customer sales = money spent by new customers on their first purchase${onlyNote}.`,
    },
    returning_customer_revenue: {
      term: 'Returning customer sales',
      text: `Returning customer sales = money spent by people who had bought before${onlyNote}.`,
    },
  }
}

export const aovHelp = (term, per) => ({
  term,
  text: `${term} = sales ÷ ${per}s.`,
  example: '$10,000 ÷ 100 = $100.',
})

// "National > Total" reads the same on every sales page.
export const TOTAL_HELP = {
  revenue: {
    term: 'Total sales',
    text: 'Total sales = treatments + salon products + Shopify orders.',
    note: 'Not included: gift cards sold in salons, account payments, shipping.',
  },
  aov: aovHelp('Average order value', 'order'),
  transactions: {
    term: 'Orders',
    text: 'Orders = salon receipts + Shopify orders (treatments and products).',
    example: 'Facial + cream paid together = 1 order.',
  },
  ...customerHelp({ bought: 'anything', onlyNote: '' }),
}
