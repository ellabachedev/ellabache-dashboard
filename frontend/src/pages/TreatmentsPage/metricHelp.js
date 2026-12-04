import { aovHelp, customerHelp } from '../../utils/salesMetricHelp.js'

// Plain-language explanations for every number on the Treatments page.
// One group per KPI section (key = section id in pageConfig.js, then API field).
export const METRIC_HELP = {
  treatments: {
    share_of_total: {
      term: 'Share of total sales',
      text: 'Share of total sales = treatment sales ÷ total sales (salons + Shopify).',
      note: 'Total sales is on the Products page.',
    },
    revenue: {
      term: 'Treatment sales',
      text: 'Treatment sales = salon treatments (facials, waxing, tinting…).',
      note: 'No products. $0 booking-form entries left out.',
    },
    aov: aovHelp('Average treatment value per booking', 'completed booking'),
    transactions: {
      term: 'Completed bookings',
      text: 'Completed bookings = paid salon visits with at least 1 treatment.',
      example: 'Facial + brow tint in one visit = 1; coming back 2 weeks later = 2.',
      note: 'Cancelled bookings and no-shows are not included (they were never paid). Called "Total Bookings" in the old Looker report.',
    },
    ...customerHelp({ bought: 'a treatment', onlyNote: ' (treatments only)' }),
  },
}

// "Retail and new customers" panels.
export const INSIGHT_HELP = {
  addOnRate: {
    term: 'Product add-on rate',
    text: 'Product add-on rate = completed bookings with a retail product ÷ all completed bookings.',
    example: 'A facial and a serum paid together counts; a facial alone does not.',
    note: 'Gift cards are not counted as a product. Categories with fewer than 100 bookings are left out.',
  },
  newCustomers: {
    term: 'New customers (with email/phone)',
    text: 'New customers = people whose first-ever Ella Baché purchase is in this period.',
    note: 'Only customers with email or phone, so salon walk-ins without contact details are not counted twice. One person can have two treatments on the first visit, so shares can add up to more than 100%.',
  },
}
