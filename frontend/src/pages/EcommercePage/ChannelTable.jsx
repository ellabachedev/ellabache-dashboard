import { useState } from 'react'
import ChangeChip from '../../components/ChangeChip.jsx'
import DataTable from '../../components/DataTable.jsx'
import { formatCount, formatMoneyWhole, formatPercent } from '../../utils/format.js'
import { isUnknownChannel } from './ecommerceConfig.js'

const PAGE_SIZE = 15

// Change vs last year: the same small ▲ / ▼ + colour as everywhere else (never colour alone)
const change = (value) => <ChangeChip change={value} compact />

const COLUMNS = [
  { key: 'channel', label: 'Channel' },
  { key: 'sessions', label: 'Sessions', numeric: true, format: formatCount, bar: true },
  { key: 'sessions_change', label: 'vs LY', numeric: true, format: change },
  { key: 'share', label: 'Share', numeric: true, format: (v) => formatPercent(v, 1) },
  { key: 'orders', label: 'Orders', numeric: true, format: formatCount },
  { key: 'revenue', label: 'Revenue', numeric: true, format: formatMoneyWhole },
  { key: 'bookings', label: 'Bookings', numeric: true, format: formatCount },
]

// One row per GA4 channel, most sessions first (as sent by the API). Untracked rows in grey.
export default function ChannelTable({ rows }) {
  const [offset, setOffset] = useState(0)
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows.slice(offset, offset + PAGE_SIZE)}
      rowKey={(row) => row.channel}
      paging={{ offset, limit: PAGE_SIZE, total: rows.length, onChange: setOffset }}
      isMuted={(row) => isUnknownChannel(row.channel)}
    />
  )
}
