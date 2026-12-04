import { TOTAL_HELP, aovHelp, customerHelp } from '../../utils/salesMetricHelp.js'

// Plain-language explanations for every number on the Treatments page.
// One group per KPI section (key = section id in pageConfig.js, then API field).
export const METRIC_HELP = {
  total: TOTAL_HELP,
  treatments: {
    revenue: {
      term: 'Treatment sales',
      text: 'Money from treatments done in salons (facials, waxing, tinting…). No products.',
      note: 'Leaves out $0 online booking-form entries, which are not sales.',
    },
    aov: aovHelp('Average treatment spend per visit', 'visit'),
    transactions: {
      term: 'Salon visits with treatments',
      text: 'How many paid salon visits included at least one treatment.',
      example: 'A facial and a brow tint in the same visit, paid once = 1 visit.',
    },
    ...customerHelp({ bought: 'a treatment', onlyNote: ' (treatments only)' }),
  },
}
