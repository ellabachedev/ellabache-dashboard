import SalesPage from '../../components/SalesPage.jsx'
import { METRIC_HELP } from './metricHelp.js'
import { BREAKDOWNS, FILTER_FIELDS, ITEMS_LABELS, KPI_SECTIONS } from './pageConfig.js'
import TreatmentInsights from './TreatmentInsights.jsx'

const CONFIG = {
  page: 'treatments',
  title: 'Treatment sales',
  subtitle: 'Treatment sales across all salons.',
  filterFields: FILTER_FIELDS,
  kpiSections: KPI_SECTIONS,
  help: METRIC_HELP,
  breakdowns: { title: 'Treatment sales breakdown', totalLabel: 'Total treatment sales', list: BREAKDOWNS },
  itemsLabels: ITEMS_LABELS,
}

// Customer Sales – Treatments: the shared sales page, plus "Retail and new customers" after the
// KPI cards.
export default function TreatmentsPage() {
  return <SalesPage config={CONFIG} renderAfterKpis={(filters) => <TreatmentInsights filters={filters} />} />
}
