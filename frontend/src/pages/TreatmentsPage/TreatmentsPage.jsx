import SalesPage from '../../components/SalesPage.jsx'
import { METRIC_HELP } from './metricHelp.js'
import { BREAKDOWNS, FILTER_FIELDS, ITEMS_LABELS, KPI_SECTIONS } from './pageConfig.js'

const CONFIG = {
  page: 'treatments',
  title: 'Treatments',
  subtitle: 'Treatment sales across all salons.',
  filterFields: FILTER_FIELDS,
  kpiSections: KPI_SECTIONS,
  help: METRIC_HELP,
  breakdowns: { title: 'Where treatment sales come from', totalLabel: 'Total treatment sales', list: BREAKDOWNS },
  itemsLabels: ITEMS_LABELS,
}

// Customer Sales – Treatments: the shared sales page with treatment settings.
export default function TreatmentsPage() {
  return <SalesPage config={CONFIG} />
}
