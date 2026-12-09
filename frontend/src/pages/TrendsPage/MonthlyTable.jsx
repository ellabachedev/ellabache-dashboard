import { useState } from 'react'
import ChangeChip from '../../components/ChangeChip.jsx'
import DataTable from '../../components/DataTable.jsx'
import { formatCount, formatMonth } from '../../utils/format.js'

const PAGE_SIZE = 12

// Change vs last year: the same small ▲ / ▼ + colour as everywhere else (never colour alone)
const change = (value) => <ChangeChip change={value} compact />

const COLUMNS = [
  { key: 'label', label: 'Month' },
  { key: 'customers', label: 'Customers', numeric: true, format: formatCount, bar: true },
  { key: 'customers_change', label: 'vs LY', numeric: true, format: change },
  { key: 'new_customers', label: 'New', numeric: true, format: formatCount },
  { key: 'new_change', label: 'vs LY', numeric: true, format: change },
  { key: 'new_with_contact', label: 'New (email/phone)', numeric: true, format: formatCount },
  { key: 'returning_customers', label: 'Returning', numeric: true, format: formatCount },
  { key: 'returning_change', label: 'vs LY', numeric: true, format: change },
]

// Month-by-month table for one channel, newest month first, 12 months per page. A month only partly
// in the dates (or in progress) is compared with the same days last year (from the API).
export default function MonthlyTable({ months }) {
  const [offset, setOffset] = useState(0)
  // A month only partly in the dates: the newest is "to date", an earlier one was cut by the start date
  const rows = [...months].reverse().map((row, index) => ({
    label: `${formatMonth(row.month)}${row.to_date ? (index === 0 ? ' (to date)' : ' (part month)') : ''}`,
    customers: row.customers.value,
    customers_change: row.customers.change,
    new_customers: row.new_customers.value,
    new_change: row.new_customers.change,
    new_with_contact: row.new_with_contact.value,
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
