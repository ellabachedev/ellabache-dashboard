import {
  BarChart3,
  DollarSign,
  Eye,
  CalendarCheck,
  MousePointerClick,
  Percent,
  Receipt,
  Repeat,
  ShoppingBag,
  ShoppingCart,
  Target,
  UserPlus,
  Wallet,
} from 'lucide-react'
import { formatCount, formatMoney, formatPercent, formatPoints } from '../../utils/format.js'

// Opens on the last 30 days to yesterday, like every page (owner, 9 Dec 2026).
export const DEFAULT_PRESET = 'last-30'

// Where each section's numbers come from (shown as a small tag under the section title).
export const SHOPIFY_TAG = { label: 'Shopify', icon: ShoppingBag }
export const GA4_TAG = { label: 'Google Analytics', icon: BarChart3 }

// Rates come as ratios (0.0244); their change is in points: −0.0047 → "−0.47 pts".
const ratePoints = (digits) => (change) =>
  formatPoints(change === null || change === undefined ? change : change * 100, digits)

// Score cards (key = API field). tone = icon tile colour by meaning (theme/glass.css).
export const STORE_CARDS = [
  { key: 'sessions', tone: 'customers', label: 'Sessions', icon: MousePointerClick, format: formatCount },
  { key: 'orders', tone: 'orders', label: 'Orders', icon: ShoppingCart, format: formatCount },
  { key: 'total_sales', tone: 'sales', label: 'Total sales', icon: Wallet, format: formatMoney },
  { key: 'average_order_value', tone: 'rate', label: 'Average order value', icon: Receipt, format: formatMoney },
  {
    key: 'conversion_rate',
    tone: 'rate',
    label: 'Conversion rate',
    icon: Percent,
    format: (v) => formatPercent(v, 2),
    // No formatRate: the change is relative to last year (−0.9%), the same as Shopify admin
  },
]

export const BOOKING_CARDS = [
  { key: 'clicks', tone: 'customers', label: 'Booking widget clicks', icon: MousePointerClick, format: formatCount },
  { key: 'bookings', tone: 'orders', label: 'Online bookings', icon: CalendarCheck, format: formatCount },
  {
    key: 'conversion_rate',
    tone: 'rate',
    label: 'Booking conversion rate',
    icon: Target,
    format: (v) => formatPercent(v, 1),
    formatRate: ratePoints(1),
  },
]

// GA4 channel rows that are not a real channel (shown in grey).
export const isUnknownChannel = (name) => /not set|unassigned|untracked/i.test(name)

// Line style per year, newest first: this year bold blue with a soft fill, last year dashed violet,
// the year before dotted grey. Colour and line style differ, so it also reads in greyscale.
export const YEAR_STYLES = [
  { colour: (c) => c.series[0], type: 'solid', width: 2.5, swatch: 'border-solid border-[var(--eb-chart-1)]' },
  { colour: (c) => c.series[3], type: 'dashed', width: 1.75, swatch: 'border-dashed border-[var(--eb-chart-4)]' },
  { colour: (c) => c.subtle, type: 'dotted', width: 1.75, swatch: 'border-dotted border-[var(--eb-subtle)]' },
  // A 3-year range can cover 4 calendar years
  { colour: (c) => c.series[2], type: 'dotted', width: 1.5, swatch: 'border-dotted border-[var(--eb-chart-3)]' },
]

// Month-by-month charts (Shopify): key = API field; format = labels/tooltips, axis = axis numbers.
// Conversion rate changes are in points (-0.47 pts), like the score card. No "Total sales" here:
// "Sales per month" (new vs returning, below) already shows online sales per month.
export const PERFORMANCE_METRICS = [
  { key: 'orders', label: 'Orders', format: formatCount, axis: formatCount },
  { key: 'average_order_value', label: 'Average order value', format: formatMoney, axis: (v) => `$${Math.round(v)}` },
  {
    key: 'conversion_rate',
    label: 'Conversion rate',
    format: (v) => formatPercent(v, 2),
    axis: (v) => formatPercent(v, 1),
  },
]

// New vs returning customers (BigQuery). colour = chart series index.
export const CUSTOMER_TYPES = [
  { key: 'returning', label: 'Returning customers', colour: 0 },
  { key: 'new', label: 'New customers', colour: 1 },
]

// "Share of sales" chart switch: which customers' share to draw (API field), in that type's colour
export const SHARE_TYPES = [
  {
    value: 'returning',
    label: 'Returning',
    field: 'returning_share',
    colour: 0,
    title: 'Sales from returning customers',
  },
  { value: 'new', label: 'New', field: 'new_share', colour: 1, title: 'Sales from new customers' },
]

// "All orders / Without gift cards" switch: which block of the API answer to show
// (both worked out in the backend).
export const GIFT_MODES = [
  { value: 'all', label: 'All orders', lastYear: 'last_year_all' },
  { value: 'without_gift', label: 'Without gift cards', lastYear: 'last_year_without_gift' },
]

// Score cards (key = API field in the highlight). tone = icon tile colour by meaning.
export const CUSTOMER_TYPE_CARDS = [
  { key: 'new_customers', tone: 'customers', label: 'New customers', icon: UserPlus, format: formatCount },
  { key: 'returning_customers', tone: 'customers', label: 'Returning customers', icon: Repeat, format: formatCount },
  { key: 'new_sales', tone: 'sales', label: 'New customer sales', icon: DollarSign, format: formatMoney },
  { key: 'returning_sales', tone: 'sales', label: 'Returning customer sales', icon: DollarSign, format: formatMoney },
  { key: 'new_aov', tone: 'rate', label: 'New customer order value', icon: Receipt, format: formatMoney },
  { key: 'returning_aov', tone: 'rate', label: 'Returning customer order value', icon: Receipt, format: formatMoney },
]

export const formatShare = (v) => formatPercent(v, 1)
export const sharePoints = ratePoints(1)
// Funnel step rates are small (3.36%), so their changes need two decimals (−0.03 pts)
export const funnelPoints = ratePoints(2)

// Visit to purchase (from /ecommerce/funnel): one icon per step, by API key
export const FUNNEL_ICONS = {
  visits: MousePointerClick,
  browsed: Eye,
  cart: ShoppingCart,
  checkout: Wallet,
  purchase: ShoppingBag,
}
// What the arrow into each step says ("68% went on to checkout")
export const FUNNEL_VERBS = {
  browsed: 'looked around',
  cart: 'added to cart',
  checkout: 'went on to checkout',
  purchase: 'finished buying',
}

// Funnel device switch (API `device`)
export const FUNNEL_DEVICES = [
  { value: 'all', label: 'All devices' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'desktop', label: 'Desktop' },
  { value: 'tablet', label: 'Tablet' },
]
