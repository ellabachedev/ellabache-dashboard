import { Gift } from 'lucide-react'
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

// One entry per KPI section (id = key in the API response). Labels are plain English (2 Dec 2026).
export const KPI_SECTIONS = [
  TOTAL_SECTION,
  {
    id: 'products',
    title: 'Product sales',
    note: 'Retail products only (creams, cleansers, gift sets…), no treatments.',
    // Follows the "Data source" filter (utils/channelScope.js).
    tags: (scope) => [{ label: scope.salons ? 'Incl. salon gift cards' : 'Incl. gift cards', icon: Gift }],
    variant: 'product',
    hero: { key: 'revenue', label: 'Product sales' },
    aovLabel: 'Average product order value',
    cells: kpiCells('Orders with products'),
  },
]

export const BREAKDOWNS = [
  // Top 8 + Others: the long tail of small categories is one grey row.
  { by: 'category', title: 'By category', topN: 8 },
  { by: 'state', title: 'By state' },
  { by: 'salon', title: 'By salon' },
]

// Text for the ranked table.
export const ITEMS_LABELS = {
  section: 'Product performance',
  card: 'Sales by product',
  item: 'Product',
  orders: 'Orders',
  quantity: 'Units sold',
  search: 'Search products…',
  empty: 'No items for these filters.',
  subtitle: 'Every product line (gift cards not included), ranked by sales',
}
