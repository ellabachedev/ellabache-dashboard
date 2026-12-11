import ChangeChip from '../../../components/ChangeChip.jsx'
import DataTable from '../../../components/DataTable.jsx'
import { formatCount, formatPercent } from '../../../utils/format.js'
import { funnelPoints } from '../ecommerceConfig.js'

const pct = (v) => formatPercent(v, 1)

// The funnel for each group (e.g. each traffic source): visits, then the share of those visits that
// added to cart, started checkout and bought, and the change in "Bought" vs last year (points).
const COLUMNS = [
  { key: 'label', label: 'Segment' },
  { key: 'visits', label: 'Visits', numeric: true, bar: true, format: formatCount },
  { key: 'share', label: 'Share', numeric: true, format: (v) => formatPercent(v, 0) },
  { key: 'cart', label: 'Added to cart', numeric: true, format: pct },
  { key: 'checkout', label: 'Started checkout', numeric: true, format: pct },
  { key: 'bought', label: 'Bought', numeric: true, format: pct },
  {
    key: 'change',
    label: 'vs last year',
    numeric: true,
    render: (row) => (row.change === null ? '—' : <ChangeChip change={row.change} formatRate={funnelPoints} compact />),
  },
]

// Plain values for the table; the rates come from the API.
const toRow = (r) => ({
  key: r.key,
  label: r.label,
  visits: r.rates.visits,
  share: r.share_of_visits,
  cart: r.rates.cart_rate,
  checkout: r.rates.checkout_rate,
  bought: r.rates.bought_rate,
  change: r.bought_rate_change,
})

export default function FunnelGroupsTable({ group }) {
  const rows = group.rows.map(toRow)
  return <DataTable columns={COLUMNS} rows={rows} rowKey={(row) => row.key} isMuted={(row) => row.key === 'other'} />
}
