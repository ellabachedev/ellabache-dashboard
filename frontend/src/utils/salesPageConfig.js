import { Ban, BadgeDollarSign, Database, Receipt, Repeat, UserCheck, UserPlus, Users } from 'lucide-react'
import { formatCount, formatMoney } from './format.js'

// Settings shared by the sales pages (Products, Treatments).

export const SOURCE_TAG = { label: 'BigQuery', icon: Database }

// The six cards next to each hero block (key = API field). transactionsLabel names the first card.
export function kpiCells(transactionsLabel) {
  return [
    { key: 'transactions', tone: 'orders', label: transactionsLabel, icon: Receipt, format: formatCount },
    { key: 'customers', tone: 'customers', label: 'Total customers', icon: Users, format: formatCount },
    { key: 'new_customers', tone: 'customers', label: 'New customers', icon: UserPlus, format: formatCount },
    {
      key: 'returning_customers',
      tone: 'customers',
      label: 'Returning customers',
      icon: UserCheck,
      format: formatCount,
    },
    {
      key: 'new_customer_revenue',
      tone: 'sales',
      label: 'New customer sales',
      icon: BadgeDollarSign,
      format: formatMoney,
    },
    {
      key: 'returning_customer_revenue',
      tone: 'sales',
      label: 'Returning customer sales',
      icon: Repeat,
      format: formatMoney,
    },
  ]
}

// "Excl. …" tag of the Total section: only what the chosen channels actually have.
function excludedText(scope) {
  const left = [scope.salons && 'salon gift cards', scope.online && 'shipping'].filter(Boolean)
  return `Excl. ${left.join(' & ')}`
}

// "National > Total" is the same section on every sales page.
export const TOTAL_SECTION = {
  id: 'total',
  title: 'Total sales',
  // note and tags follow the "Data source" filter (scope = utils/channelScope.js).
  note: (scope) => `Everything sold in ${scope.text} in this period.`,
  // The note already names the channels, so the only tag is what is left out.
  tags: (scope) => [
    // Salon gift cards are not revenue (is_revenue = 0); Shopify gift cards are, so they count here.
    // Shipping is only on Shopify orders. Full detail (incl. account payments) is in the explanation.
    { label: excludedText(scope), icon: Ban },
  ],
  variant: 'total',
  hero: { key: 'revenue', label: 'Total sales' },
  aovLabel: 'Average order value',
  cells: kpiCells('Orders'),
}
