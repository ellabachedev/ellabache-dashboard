import { kpiCells } from '../../utils/salesPageConfig.js'

// Filters shown on this page (names match the API). Same set as the old report's Treatments page.
export const FILTER_FIELDS = [
  { name: 'treatment_category', label: 'Treatment category' },
  { name: 'state', label: 'State' },
  { name: 'salon', label: 'Salon' },
  { name: 'active_salon', label: 'Active salon' },
  { name: 'data_source', label: 'Data source' },
]

// One entry per KPI section (id = key in the API response).
// No "Total sales" section here (owner's choice, 4 Dec 2026): it is on page 1 (Products) and a
// category filter would quietly shrink it. A share line gives the context instead.
export const KPI_SECTIONS = [
  {
    id: 'treatments',
    title: 'Treatment sales',
    note: 'Treatments done in salons (facials, waxing, tinting…), no products.',
    // "Treatments = 66% of total sales" under the title; hidden when a treatment category is
    // chosen (the total would then be that category only, so the share means nothing).
    shareOfTotal: { label: 'Treatments', hideWhenFilter: 'treatment_category' },
    variant: 'product',
    hero: { key: 'revenue', label: 'Treatment sales' },
    aovLabel: 'Average treatment value per booking',
    cells: kpiCells('Completed bookings'),
  },
]

export const BREAKDOWNS = [
  // Top 8 + Others: the long tail of small categories is one grey row.
  { by: 'category', title: 'By treatment category', topN: 8 },
  { by: 'state', title: 'By state' },
  { by: 'salon', title: 'By salon' },
]

// Text for the ranked table.
export const ITEMS_LABELS = {
  section: 'Treatment performance',
  card: 'Sales by treatment',
  item: 'Treatment',
  orders: 'Bookings',
  quantity: 'Treatments done',
  search: 'Search treatments…',
  empty: 'No treatments for these filters.',
  subtitle: 'Every treatment, ranked by sales',
}
