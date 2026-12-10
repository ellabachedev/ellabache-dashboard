import SalesPage from '../../components/SalesPage.jsx'
import { METRIC_HELP } from './metricHelp.js'
import { BREAKDOWNS, FILTER_FIELDS, ITEMS_LABELS, KPI_SECTIONS } from './pageConfig.js'
import SalesByChannel from './SalesByChannel.jsx'

const CONFIG = {
  page: 'products',
  title: 'Product sales',
  // Follows the "Data source" filter, e.g. "…across salons and Shopify."
  monthlyLabel: 'Product sales',
  filterFields: FILTER_FIELDS,
  kpiSections: KPI_SECTIONS,
  help: METRIC_HELP,
  breakdowns: {
    title: 'Product sales breakdown',
    // Gift cards sold are left out of the lists (own panel above), so this is below the KPI card.
    totalLabel: 'Total product sales, excl. gift cards',
    list: BREAKDOWNS,
  },
  itemsLabels: ITEMS_LABELS,
}

// Customer Sales – Products: the shared sales page, plus "Sales by channel" after the KPI cards.
export default function ProductsPage() {
  return (
    <SalesPage
      config={CONFIG}
      renderAfterKpis={(filters, scope) => <SalesByChannel filters={filters} scope={scope} />}
    />
  )
}
