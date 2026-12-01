import { Ban, BadgeDollarSign, Database, Globe, Receipt, Repeat, UserCheck, UserPlus, Users } from 'lucide-react'
import { formatCount, formatMoney } from './format.js'

// Settings shared by the sales pages (Products, Treatments).

export const SOURCE_TAG = { label: 'BigQuery', icon: Database }

// The six cards next to each hero block (key = API field). transactionsLabel names the first card.
export function kpiCells(transactionsLabel) {
  return [
    { key: 'transactions', label: transactionsLabel, icon: Receipt, format: formatCount },
    { key: 'customers', label: 'Customers', icon: Users, format: formatCount },
    { key: 'new_customers', label: 'New customers', icon: UserPlus, format: formatCount },
    { key: 'returning_customers', label: 'Returning customers', icon: UserCheck, format: formatCount },
    { key: 'new_customer_revenue', label: 'New customer revenue', icon: BadgeDollarSign, format: formatMoney },
    { key: 'returning_customer_revenue', label: 'Returning customer revenue', icon: Repeat, format: formatMoney },
  ]
}

// "National > Total" is the same section on every sales page.
export const TOTAL_SECTION = {
  id: 'total',
  title: 'Total sales',
  tags: [
    { label: 'Salons + online', icon: Globe },
    // Salon gift cards are not revenue (is_revenue = 0); Shopify gift cards are, so they count here.
    // Full detail (incl. account payments) is in the Total revenue explanation.
    { label: 'Excl. salon gift cards & shipping', icon: Ban },
  ],
  variant: 'total',
  hero: { key: 'revenue', label: 'Total revenue' },
  aovLabel: 'Average order value',
  cells: kpiCells('Transactions'),
}
