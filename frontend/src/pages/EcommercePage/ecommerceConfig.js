import {
  BarChart3,
  CalendarCheck,
  Megaphone,
  MousePointerClick,
  Percent,
  Receipt,
  Search,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Target,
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
    formatRate: ratePoints(2),
  },
]

export const BOOKING_CARDS = [
  { key: 'clicks', tone: 'customers', label: '“Book now” clicks', icon: MousePointerClick, format: formatCount },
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

export const AD_CARDS = [
  { key: 'total', tone: 'sales', label: 'Total ad spend', icon: Megaphone, format: formatMoney },
  { key: 'google', tone: 'sales', label: 'Google Ads', icon: Search, format: formatMoney },
  { key: 'meta', tone: 'sales', label: 'Meta Ads', icon: Smartphone, format: formatMoney },
]

// GA4 channel rows that are not a real channel (shown in grey).
export const isUnknownChannel = (name) => /not set|unassigned|untracked/i.test(name)
