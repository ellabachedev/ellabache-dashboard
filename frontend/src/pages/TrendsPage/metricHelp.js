// Plain-language explanations for the Trends page (simple words + a small example; owner, 9 Dec 2026).
// Wording only; keep in sync with docs/metrics.md.
// Note: "new" here means new to the chosen channel (Salons or Shopify), which is different from the
// Products and Treatments pages (new to Ella Baché anywhere). Salons = Shortcuts Enterprise + POS.

export const TRENDS_HELP = {
  customers: {
    term: 'Total customers',
    text: 'Total customers = people who bought something that month (treatments, products or gift cards).',
    example: 'Anna visits 3 times in November → 1 customer.',
    note: 'All channels counts a person once, even if they bought in a salon and on Shopify.',
  },
  new_customers: {
    term: 'New customers',
    text: 'New customers = people buying in this channel for the first time.',
    example: 'A Shopify customer’s first salon visit counts as new for Salons.',
    note: 'Salon walk-ins without email or phone can be counted as new each visit.',
  },
  new_with_contact: {
    term: 'New customers (with email/phone)',
    text: 'New customers (with email/phone) = new customers we can identify.',
    note: 'The more reliable new count: walk-ins without contact details are left out.',
  },
  returning_customers: {
    term: 'Returning customers',
    text: 'Returning customers = total customers − new customers.',
    example: 'Tom has had facials for 2 years and comes again in November → returning.',
  },
}
