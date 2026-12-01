import { TOTAL_HELP, customerHelp } from '../../utils/salesMetricHelp.js'

// Plain-language explanations for every number on the Treatments page.
// One group per KPI section (key = section id in pageConfig.js, then API field).
export const METRIC_HELP = {
  total: TOTAL_HELP,
  treatments: {
    revenue: {
      term: 'Treatment revenue',
      text: 'Money from treatments done in salons, such as facials, waxing and tinting. No products.',
      note: 'Leaves out $0 online booking-form entries, which are not sales.',
    },
    aov: {
      term: 'Average spend per visit',
      text: 'Average treatment spend per salon visit: treatment revenue ÷ treatment visits.',
      example: '$8,000 from 100 visits = $80 a visit.',
    },
    transactions: {
      term: 'Treatment visits',
      text: 'Paid salon visits that included at least one treatment.',
      example: 'A facial and a brow tint in the same visit, paid once → 1 visit.',
    },
    ...customerHelp({ bought: 'a treatment', onlyNote: ' (treatments only)' }),
  },
}
