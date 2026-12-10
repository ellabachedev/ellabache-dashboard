import { useState } from 'react'
import DataTable from '../../components/DataTable.jsx'
import { formatMoneyWhole, formatMonth } from '../../utils/format.js'
import { formatShare } from './ecommerceConfig.js'

// Long ranges: 12 months a page
const PAGE_SIZE = 12
// Tables show whole numbers (2,718), never 2.7K
const formatWhole = (v) => (v === null || v === undefined ? '—' : v.toLocaleString('en-AU'))

const COLUMNS = [
  { key: 'label', label: 'Month' },
  { key: 'new_customers', label: 'New customers', numeric: true, format: formatWhole },
  { key: 'returning_customers', label: 'Returning customers', numeric: true, format: formatWhole },
  { key: 'new_sales', label: 'New sales', numeric: true, format: formatMoneyWhole },
  { key: 'returning_sales', label: 'Returning sales', numeric: true, format: formatMoneyWhole },
  { key: 'returning_share', label: 'Returning share', numeric: true, format: formatShare },
]

// One row per month (newest first). Numbers come straight from the API; order values are on the cards.
// months: API `months`; mode: a GIFT_MODES entry.
export default function CustomerTypesTable({ months, mode }) {
  const [offset, setOffset] = useState(0)
  const rows = months
    .map((m) => ({
      ...m[mode.value],
      month: m.month,
      label: `${formatMonth(m.month)}${m.to_date ? ' (to date)' : ''}`,
    }))
    .reverse()
  // Back to the first page when the dates change and the old page no longer exists
  const start = offset < rows.length ? offset : 0
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows.slice(start, start + PAGE_SIZE)}
      rowKey={(row) => row.month}
      paging={{ offset: start, limit: PAGE_SIZE, total: rows.length, onChange: setOffset }}
    />
  )
}
