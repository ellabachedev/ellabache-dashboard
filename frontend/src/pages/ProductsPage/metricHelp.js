import { TOTAL_HELP, aovHelp, customerHelp } from '../../utils/salesMetricHelp.js'

// Plain-language explanations for every number on the Products page.
// One group per KPI section (key = section id in pageConfig.js, then API field).
export const METRIC_HELP = {
  total: TOTAL_HELP,
  products: {
    revenue: {
      term: 'Product revenue',
      text: 'Money from retail products sold in salons and online. No treatments.',
      note: 'Includes gift cards sold in salons, because the salon system records them as products.',
    },
    aov: aovHelp('transaction that included a product'),
    transactions: {
      term: 'Product transactions',
      text: 'Sales that included at least one product. A receipt with 2 products and a treatment counts once.',
    },
    ...customerHelp({ bought: 'a product', onlyNote: ' (products only)' }),
  },
}
