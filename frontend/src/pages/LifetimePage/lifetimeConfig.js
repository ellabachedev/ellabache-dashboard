import { CalendarClock, Gem, Repeat, ShoppingCart, UserRound, Users } from 'lucide-react'
import { formatCount, formatDecimal, formatMoney, formatPercent, formatYears } from '../../utils/format.js'

// Filters on this page (names match the API). They choose which customers count as "bought in
// these dates"; the all-time section ignores them.
export const FILTER_FIELDS = [
  { name: 'salon', label: 'Salon' },
  { name: 'state', label: 'State' },
  { name: 'data_source', label: 'Data source' },
]

// Opens on the last 30 days to yesterday, like the sales pages (owner, 9 Dec 2026).
export const DEFAULT_PRESET = 'last-30'

// Cards for "customers who bought in these dates" (key = API field).
export const ACTIVE_CARDS = [
  { key: 'customers', tone: 'customers', label: 'Customers', icon: Users, format: formatCount },
  { key: 'avg_value', tone: 'sales', label: 'Average customer value', icon: Gem, format: formatMoney },
  { key: 'orders_per_customer', tone: 'loyalty', label: 'Orders per customer', icon: Repeat, format: formatDecimal },
  { key: 'avg_order_value', tone: 'rate', label: 'Average order value', icon: ShoppingCart, format: formatMoney },
  { key: 'lifespan_years', tone: 'loyalty', label: 'Customer lifespan', icon: CalendarClock, format: formatYears },
  { key: 'one_order_share', tone: 'loyalty', label: 'Bought only once', icon: UserRound, format: formatPercent },
]

// Cards for all customers ever (key = API field in summary).
export const ALL_CARDS = [
  { key: 'avg_value', tone: 'sales', label: 'Average customer value', icon: Gem, format: formatMoney },
  { key: 'median_value', tone: 'sales', label: 'Typical customer value (median)', icon: Users, format: formatMoney },
  { key: 'orders_per_customer', tone: 'loyalty', label: 'Orders per customer', icon: Repeat, format: formatDecimal },
  { key: 'avg_order_value', tone: 'rate', label: 'Average order value', icon: ShoppingCart, format: formatMoney },
  { key: 'lifespan_years', tone: 'loyalty', label: 'Customer lifespan', icon: CalendarClock, format: formatYears },
  { key: 'one_order_share', tone: 'loyalty', label: 'Bought only once', icon: UserRound, format: formatPercent },
]

// Where customers buy (API group → label). Channel names as on every page.
export const GROUP_LABELS = { salons: 'Salons only', shopify: 'Shopify only', both: 'Salons and Shopify' }
// Customers with orders but $0 spend (free items only): in no group, shown as a grey slice
export const ZERO_SPEND_LABEL = '$0 spend (free items)'
