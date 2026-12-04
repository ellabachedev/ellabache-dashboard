import SalesPage from '../../components/SalesPage.jsx'
import GiftCardsSection from './GiftCardsSection.jsx'
import ProductChannelSplit from './ProductChannelSplit.jsx'
import { METRIC_HELP } from './metricHelp.js'
import { BREAKDOWNS, FILTER_FIELDS, ITEMS_LABELS, KPI_SECTIONS } from './pageConfig.js'

const CONFIG = {
  page: 'products',
  title: 'Products',
  // Follows the "Data source" filter, e.g. "…across salons and Shopify (online)."
  subtitle: (scope) => `Product sales across ${scope.text}.`,
  filterFields: FILTER_FIELDS,
  kpiSections: KPI_SECTIONS,
  help: METRIC_HELP,
  breakdowns: { title: 'Product sales breakdown', totalLabel: 'Total product sales', list: BREAKDOWNS },
  itemsLabels: ITEMS_LABELS,
}

// Customer Sales – Products: the shared sales page, plus gift cards sold (salons vs online) at the end.
export default function ProductsPage() {
  return (
    <SalesPage
      config={CONFIG}
      renderAfterKpis={(filters, scope) => <ProductChannelSplit filters={filters} scope={scope} />}
      renderExtra={(filters, scope) => <GiftCardsSection filters={filters} scope={scope} />}
    />
  )
}
