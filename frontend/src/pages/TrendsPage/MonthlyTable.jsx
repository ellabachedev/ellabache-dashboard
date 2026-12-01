import { useState } from 'react'
import DataTable from '../../components/DataTable.jsx'
import { formatChange, formatCount, formatMonth } from '../../utils/format.js'

const PAGE_SIZE = 12

// A change cell: the same "▲ / ▼" + colour as the KPI chips (arrow and colour, never colour alone).
function Change({ value }) {
  if (value === null || value === undefined) return <span className="text-subtle">—</span>
  const tone = value > 0 ? 'text-success-ink' : value < 0 ? 'text-danger-ink' : 'text-body'
  return <span className={`font-medium ${tone}`}>{`${value > 0 ? '▲' : value < 0 ? '▼' : ''} ${formatChange(value)}`}</span>
}

const COLUMNS = [
  { key: 'label', label: 'Month' },
  { key: 'customers', label: 'Customers', numeric: true, format: formatCount },
  { key: 'customers_change', label: 'vs last year', numeric: true, format: (v) => <Change value={v} /> },
  { key: 'new_customers', label: 'New', numeric: true, format: formatCount, bar: true },
  { key: 'new_change', label: 'vs last year', numeric: true, format: (v) => <Change value={v} /> },
  { key: 'returning_customers', label: 'Returning', numeric: true, format: formatCount },
  { key: 'returning_change', label: 'vs last year', numeric: true, format: (v) => <Change value={v} /> },
]

// Month-by-month table for one channel, newest month first, 12 months per page.
export default function MonthlyTable({ months }) {
  const [offset, setOffset] = useState(0)
  const rows = [...months].reverse().map((row) => ({
    label: `${formatMonth(row.month)}${row.to_date ? ' (to date)' : ''}`,
    customers: row.customers.value,
    customers_change: row.customers.change,
    new_customers: row.new_customers.value,
    new_change: row.new_customers.change,
    returning_customers: row.returning_customers.value,
    returning_change: row.returning_customers.change,
  }))

  return (
    <DataTable
      columns={COLUMNS}
      rows={rows.slice(offset, offset + PAGE_SIZE)}
      rowKey={(row) => row.label}
      paging={{ offset, limit: PAGE_SIZE, total: rows.length, onChange: setOffset }}
    />
  )
}
