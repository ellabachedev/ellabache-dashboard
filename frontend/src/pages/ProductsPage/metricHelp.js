import { TOTAL_HELP, aovHelp, customerHelp } from '../../utils/salesMetricHelp.js'

// Plain-language explanations for every number on the Products page.
// One group per KPI section (key = section id in pageConfig.js, then API field).
export const METRIC_HELP = {
  total: TOTAL_HELP,
  products: {
    revenue: {
      term: 'Product sales',
      text: 'Money from retail products (creams, cleansers, gift sets…) sold in salons and online. No treatments.',
      note: 'Includes gift cards sold in salons, because the salon system records them as products.',
    },
    aov: aovHelp('Average product spend per order', 'order with products'),
    transactions: {
      term: 'Orders with products',
      text: 'How many orders included at least one product.',
      example: 'A receipt with 2 creams and a facial = 1 order with products.',
    },
    ...customerHelp({ bought: 'a product', onlyNote: ' (products only)' }),
  },
}
