import { BadgeCheck, UserCheck, UserPlus, Users } from 'lucide-react'

// Filters on this page (names match the API). Salon data only, so no "Data source" filter.
export const FILTER_FIELDS = [
  { name: 'state', label: 'State' },
  { name: 'salon', label: 'Salon' },
  { name: 'active_salon', label: 'Active salon' },
]

// Score cards (key = API field in `total`). Labels: business terms (CLAUDE.md section 7).
export const CARDS = [
  { key: 'customers', tone: 'customers', label: 'Total customers', icon: Users },
  { key: 'new_customers', tone: 'customers', label: 'New customers', icon: UserPlus },
  { key: 'new_with_contact', tone: 'customers', label: 'New customers (with email/phone)', icon: BadgeCheck },
  { key: 'returning_customers', tone: 'customers', label: 'Returning customers', icon: UserCheck },
]

// Salon groups the chart can show (value = API field of each month), like the old Looker page's
// "All Salons", "All Active Salons" and "All Inactive Salons" charts.
export const SALON_GROUPS = [
  { value: 'all', label: 'All', title: 'all salons' },
  { value: 'active', label: 'Active', title: 'active salons' },
  { value: 'inactive', label: 'Inactive', title: 'inactive salons' },
]

// Chart measures (Total / New / Returning) are shared with Trends: utils/chartMeasures.js
export { CHART_MEASURES } from '../../utils/chartMeasures.js'
