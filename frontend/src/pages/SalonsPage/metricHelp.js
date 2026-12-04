// Plain-language explanations for the Salons Year on Year page ("Name = a + b" style).
// Wording only: the real rules live in the backend SQL. Keep in sync with docs/metrics.md.
export const SALONS_HELP = {
  customers: {
    term: 'Total customers',
    text: 'Total customers = different people who visited a salon (any purchase).',
    example: 'Anna visits 3 times → 1 customer. Visits to 2 salons → 1 customer in the total, 1 in each salon row.',
  },
  new_customers: {
    term: 'New customers',
    text: 'New customers = total customers − returning customers.',
    note: 'Customers without email or phone may be counted as new on every visit, so this runs high. See "with email/phone".',
  },
  new_with_contact: {
    term: 'New customers (with email/phone)',
    text: 'New customers (with email/phone) = new customers we can identify by email or phone.',
    note: 'The more reliable count of new customers: walk-ins without contact details are left out.',
  },
  returning_customers: {
    term: 'Returning customers',
    text: 'Returning customers = people who had bought from Ella Baché before (online or in a salon).',
  },
}
