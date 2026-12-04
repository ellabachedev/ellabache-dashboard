import { TOTAL_HELP, aovHelp, customerHelp } from '../../utils/salesMetricHelp.js'

// Plain-language explanations for every number on the Treatments page.
// One group per KPI section (key = section id in pageConfig.js, then API field).
export const METRIC_HELP = {
  total: TOTAL_HELP,
  treatments: {
    revenue: {
      term: 'Treatment sales',
      text: 'Treatment sales = salon treatments (facials, waxing, tinting…).',
      note: 'No products. $0 booking-form entries left out.',
    },
    aov: aovHelp('Average treatment value per visit', 'visit'),
    transactions: {
      term: 'Salon visits with treatments',
      text: 'Salon visits with treatments = paid visits with at least 1 treatment.',
      example: 'Facial + brow tint, paid once = 1 visit.',
    },
    ...customerHelp({ bought: 'a treatment', onlyNote: ' (treatments only)' }),
  },
}
