import { BadgeCheck, UserCheck, UserPlus, Users } from 'lucide-react'

// Filters on this page (names match the API). Salon data only, so no "Data source" filter.
export const FILTER_FIELDS = [
  { name: 'state', label: 'State' },
  { name: 'salon', label: 'Salon' },
  { name: 'active_salon', label: 'Active salon' },
]

// Score cards (key = API field in `total`). Labels: business terms (CLAUDE.md section 7).
export const CARDS = [
  { key: 'customers', label: 'Total customers', icon: Users },
  { key: 'new_customers', label: 'New customers', icon: UserPlus },
  { key: 'new_with_contact', label: 'New customers (with email/phone)', icon: BadgeCheck },
  { key: 'returning_customers', label: 'Returning customers', icon: UserCheck },
]

// Salon groups the chart can show (value = API field of each month), like the old Looker page's
// "All Salons", "All Active Salons" and "All Inactive Salons" charts.
export const SALON_GROUPS = [
  { value: 'all', label: 'All', title: 'all salons' },
  { value: 'active', label: 'Active', title: 'active salons' },
  { value: 'inactive', label: 'Inactive', title: 'inactive salons' },
]

// Measures the chart can show (value = API field of each month; label = switch text; title = chart title).
export const CHART_MEASURES = [
  { value: 'customers', label: 'Total', title: 'Total customers' },
  { value: 'new_customers', label: 'New', title: 'New customers' },
  { value: 'returning_customers', label: 'Returning', title: 'Returning customers' },
]
