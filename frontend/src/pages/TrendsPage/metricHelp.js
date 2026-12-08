// Plain-language explanations for the Trends page. Wording only; keep in sync with docs/metrics.md.
// Note: "new" here means new to the chosen channel, which is different from the Products and
// Treatments pages (new to Ella Baché anywhere). Rebuilt 8 Dec 2026 from the sales data: salons
// now include both Shortcuts systems (Enterprise + POS), like the Salons page.

export const TRENDS_HELP = {
  customers: {
    term: 'Total customers',
    text: 'Total customers = different people who bought in this channel that month.',
    example: 'Buys 3 times → 1 customer.',
    note: 'Salons = all salons (Shortcuts Enterprise + POS), the same as the Salons page.',
  },
  new_customers: {
    term: 'New to this channel',
    text: 'New to this channel = first-ever purchase in this channel.',
    example: 'A Shopify customer’s first salon visit counts as new for Salons.',
    note: 'On Products and Treatments, “new” means new to Ella Baché anywhere. Customers without email or phone may be counted as new more than once.',
  },
  new_with_contact: {
    term: 'New (with email/phone)',
    text: 'New (with email/phone) = new to this channel, counting only customers with email or phone.',
    note: 'The more reliable count: salon walk-ins without contact details are left out.',
  },
  returning_customers: {
    term: 'Returning to this channel',
    text: 'Returning to this channel = total customers − new to this channel.',
  },
}
