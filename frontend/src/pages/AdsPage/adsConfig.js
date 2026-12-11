import { BadgeDollarSign, Coins, Megaphone, Search, ShoppingBag, Smartphone } from 'lucide-react'
import { formatMoney } from '../../utils/format.js'

// Opens on the last 30 days to yesterday, like every page (owner, 9 Dec 2026).
export const DEFAULT_PRESET = 'last-30'

// Ad efficiency (from /ecommerce/ad-efficiency). Ad spend per order: lower is better, so a fall is green.
export const EFFICIENCY_CARDS = [
  {
    key: 'sales_per_ad_dollar',
    tone: 'rate',
    label: 'Sales per $1 of ads',
    icon: BadgeDollarSign,
    format: formatMoney,
  },
  {
    key: 'ad_cost_per_order',
    tone: 'rate',
    label: 'Ad spend per order',
    icon: Coins,
    format: formatMoney,
    lowerIsBetter: true,
  },
  { key: 'google_return', tone: 'rate', label: 'Google Ads return per $1', icon: Search, format: formatMoney },
  { key: 'meta_return', tone: 'rate', label: 'Meta Ads return per $1', icon: Smartphone, format: formatMoney },
]

// Brand vs non-brand search (from /ecommerce/paid-search): one column per campaign type.
export const CAMPAIGN_TYPES = [
  { key: 'brand', label: 'Brand search', note: 'People searching for Ella Baché by name' },
  { key: 'non_brand', label: 'Non-brand ads', note: 'Search, shopping and video ads for everything else' },
]

// The three cards in each column. tone sets the icon colour (blue = money, teal = rate).
export const PAID_SEARCH_CARDS = [
  { key: 'sales', tone: 'sales', label: 'Sales', icon: ShoppingBag, format: formatMoney },
  { key: 'spend', tone: 'sales', label: 'Ad spend', icon: Megaphone, format: formatMoney },
  { key: 'return_per_dollar', tone: 'rate', label: 'Return per $1', icon: BadgeDollarSign, format: formatMoney },
]

// Campaign table (from /ecommerce/ad-campaigns)
// salon_local = Google Ads "Store Location" campaigns, listed on their own (owner, 11 Dec 2026)
export const PLATFORMS = { google: 'Google Ads', meta: 'Meta Ads', salon_local: 'Salon local ads' }
// Platform switch above the table
export const PLATFORM_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'google', label: 'Google Ads' },
  { value: 'meta', label: 'Meta Ads' },
  { value: 'salon_local', label: 'Salon local' },
]

// Warning flag per campaign, in plain words. warn = amber pill; otherwise a quiet grey pill.
export const CAMPAIGN_FLAGS = {
  below_one: { label: 'Under $1', warn: true, hint: 'Each $1 spent brought back less than $1 of sales.' },
  no_sales: { label: 'No sales', warn: true, hint: 'Money was spent but no sale was tracked to it.' },
  not_for_sales: {
    label: 'Not for sales',
    warn: false,
    hint: 'Aims at visits or being seen, so few direct sales are expected.',
  },
}
