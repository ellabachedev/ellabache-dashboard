import { Ban, BadgeDollarSign, Database, Globe, Receipt, Repeat, UserCheck, UserPlus, Users } from 'lucide-react'
import { formatCount, formatMoney } from './format.js'

// Settings shared by the sales pages (Products, Treatments).

export const SOURCE_TAG = { label: 'BigQuery', icon: Database }

// The six cards next to each hero block (key = API field). transactionsLabel names the first card.
export function kpiCells(transactionsLabel) {
  return [
    { key: 'transactions', label: transactionsLabel, icon: Receipt, format: formatCount },
    { key: 'customers', label: 'Unique customers', icon: Users, format: formatCount },
    { key: 'new_customers', label: 'First-time customers', icon: UserPlus, format: formatCount },
    { key: 'returning_customers', label: 'Repeat customers', icon: UserCheck, format: formatCount },
    { key: 'new_customer_revenue', label: 'Spend by first-time customers', icon: BadgeDollarSign, format: formatMoney },
    { key: 'returning_customer_revenue', label: 'Spend by repeat customers', icon: Repeat, format: formatMoney },
  ]
}

// "National > Total" is the same section on every sales page.
export const TOTAL_SECTION = {
  id: 'total',
  title: 'Total sales',
  note: 'Everything sold in salons and online in this period.',
  tags: [
    { label: 'Salons + online', icon: Globe },
    // Salon gift cards are not revenue (is_revenue = 0); Shopify gift cards are, so they count here.
    // Full detail (incl. account payments) is in the Total revenue explanation.
    { label: 'Excl. salon gift cards & shipping', icon: Ban },
  ],
  variant: 'total',
  hero: { key: 'revenue', label: 'Total sales' },
  aovLabel: 'Average spend per order',
  cells: kpiCells('Orders'),
}
