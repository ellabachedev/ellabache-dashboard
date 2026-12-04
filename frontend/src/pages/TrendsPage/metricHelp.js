// Plain-language explanations for the Trends page. Wording only; keep in sync with docs/metrics.md.
// Note: "new" here means new to the chosen channel, which is different from the Products and
// Treatments pages (new to Ella Baché anywhere).

export const TRENDS_HELP = {
  customers: {
    term: 'Total customers',
    text: 'Total customers =different people who bought in this channel that month.',
    example: 'Buys 3 times → 1 customer.',
  },
  new_customers: {
    term: 'New to this channel',
    text: 'New to this channel = first purchase in this channel.',
    note: 'On Products and Treatments, “new” means new to Ella Baché anywhere.',
  },
  returning_customers: {
    term: 'Returning to this channel',
    text: 'Returning to this channel = bought in this channel before.',
  },
}
