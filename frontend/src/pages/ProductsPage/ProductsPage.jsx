import SalesPage from '../../components/SalesPage.jsx'
import GiftCardsSection from './GiftCardsSection.jsx'
import { METRIC_HELP } from './metricHelp.js'
import { BREAKDOWNS, FILTER_FIELDS, ITEMS_LABELS, KPI_SECTIONS } from './pageConfig.js'

const CONFIG = {
  page: 'products',
  title: 'Products',
  subtitle: 'Product sales across salons and online.',
  filterFields: FILTER_FIELDS,
  kpiSections: KPI_SECTIONS,
  help: METRIC_HELP,
  breakdowns: { title: 'Where product revenue comes from', totalLabel: 'Total product revenue', list: BREAKDOWNS },
  itemsLabels: ITEMS_LABELS,
}

// Customer Sales – Products: the shared sales page, plus online gift cards at the end.
export default function ProductsPage() {
  return <SalesPage config={CONFIG} renderExtra={(filters) => <GiftCardsSection filters={filters} />} />
}
