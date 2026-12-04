import { Scissors, Store } from 'lucide-react'
import { kpiCells, TOTAL_SECTION } from '../../utils/salesPageConfig.js'

// Filters shown on this page (names match the API). Same set as the old report's Treatments page.
export const FILTER_FIELDS = [
  { name: 'treatment_category', label: 'Treatment category' },
  { name: 'state', label: 'State' },
  { name: 'salon', label: 'Salon' },
  { name: 'active_salon', label: 'Active salon' },
  { name: 'data_source', label: 'Data source' },
]

// One entry per KPI section (id = key in the API response).
export const KPI_SECTIONS = [
  TOTAL_SECTION,
  {
    id: 'treatments',
    title: 'Treatment sales',
    note: 'Treatments done in salons (facials, waxing, tinting…), no products.',
    tags: [{ label: 'Salons only', icon: Store }],
    variant: 'product',
    hero: { key: 'revenue', label: 'Treatment sales' },
    aovLabel: 'Average treatment spend per visit',
    cells: kpiCells('Salon visits with treatments'),
  },
]

export const BREAKDOWNS = [
  { by: 'category', title: 'By treatment category' },
  { by: 'state', title: 'By state' },
  { by: 'salon', title: 'By salon' },
]

// Text for the ranked table.
export const ITEMS_LABELS = {
  section: 'Treatment performance',
  card: 'Sales by treatment',
  item: 'Treatment',
  orders: 'Visits',
  quantity: 'Treatments done',
  search: 'Search treatments…',
  empty: 'No treatments for these filters.',
  scopeTag: { label: 'All treatments', icon: Scissors },
}
