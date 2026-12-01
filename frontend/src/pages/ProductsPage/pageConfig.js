import { Layers, Store } from 'lucide-react'
import { kpiCells, TOTAL_SECTION } from '../../utils/salesPageConfig.js'

// Filters shown on this page (names match the API).
export const FILTER_FIELDS = [
  { name: 'product_category', label: 'Product category' },
  { name: 'gift_card', label: 'Gift card' },
  { name: 'uniform', label: 'Uniform' },
  { name: 'state', label: 'State' },
  { name: 'salon', label: 'Salon' },
  { name: 'active_salon', label: 'Active salon' },
  { name: 'data_source', label: 'Data source' },
]

// One entry per KPI section (id = key in the API response). Labels follow the old report.
export const KPI_SECTIONS = [
  TOTAL_SECTION,
  {
    id: 'products',
    title: 'Product sales',
    note: 'Products only, no treatments.',
    tags: [{ label: 'Incl. salon gift cards', icon: Store }],
    variant: 'product',
    hero: { key: 'revenue', label: 'Product revenue' },
    aovLabel: 'Average order value',
    cells: kpiCells('Product transactions'),
  },
]

export const BREAKDOWNS = [
  { by: 'category', title: 'By category' },
  { by: 'state', title: 'By state' },
  { by: 'salon', title: 'By salon' },
]

// Text for the ranked table.
export const ITEMS_LABELS = {
  section: 'Product performance',
  card: 'Revenue by item',
  item: 'Item name',
  orders: 'Total orders',
  quantity: 'Total quantity',
  search: 'Search items…',
  empty: 'No items for these filters.',
  scopeTag: { label: 'All product lines', icon: Layers },
}
