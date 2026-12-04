import { useMemo, useState } from 'react'
import ChangeChip from '../../components/ChangeChip.jsx'
import ChartCard from '../../components/ChartCard.jsx'
import DataTable from '../../components/DataTable.jsx'
import SearchInput from '../../components/SearchInput.jsx'
import { TableSkeleton } from '../../components/Skeleton.jsx'
import { formatCount } from '../../utils/format.js'
import { monthFilters, monthsBetween } from './months.js'
import { useSalonsSummary } from './useSalonsQueries.js'

const PAGE_SIZE = 15
// Salon sales with no salon name (label set in queries/salons/summary.sql): counted in the totals,
// always shown last and in grey, never ranked (owner's choice, 4 Dec 2026).
export const NO_SALON = 'No salon recorded'
const isNoSalon = (row) => row.salon === NO_SALON

// Change vs last year as a small ▲ / ▼ rate (arrow and colour, so it reads in greyscale too).
const change = (value) => <ChangeChip change={value} compact />

// Table columns. The API sends each measure as { value, previous, change }; rows are flattened
// below so every column reads one plain field.
const COLUMNS = [
  { key: 'salon', label: 'Salon', sortable: true },
  { key: 'active', label: 'Active', sortable: true },
  { key: 'customers', label: 'Customers', numeric: true, format: formatCount, bar: true, sortable: true },
  { key: 'customers_change', label: 'vs LY', numeric: true, format: change, sortable: true },
  { key: 'new_customers', label: 'New', numeric: true, format: formatCount, sortable: true },
  { key: 'new_customers_change', label: 'vs LY', numeric: true, format: change, sortable: true },
  { key: 'returning_customers', label: 'Returning', numeric: true, format: formatCount, sortable: true },
  { key: 'returning_customers_change', label: 'vs LY', numeric: true, format: change, sortable: true },
]

// { customers: { value, change } } -> { customers: value, customers_change: change }
function flatten(row) {
  // "Active" means nothing for sales without a salon, so show a dash there
  const flat = { salon: row.salon, active: row.salon === NO_SALON ? '—' : row.active }
  for (const key of ['customers', 'new_customers', 'returning_customers']) {
    flat[key] = row[key].value
    flat[`${key}_change`] = row[key].change
  }
  return flat
}

// Sort: numbers high-to-low or low-to-high; empty values (no last year) always last; the
// "No salon recorded" row after everything.
function sortRows(rows, { by, dir }) {
  const sign = dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    if (isNoSalon(a) !== isNoSalon(b)) return isNoSalon(a) ? 1 : -1
    const x = a[by]
    const y = b[by]
    if (x === null || x === undefined) return 1
    if (y === null || y === undefined) return -1
    return typeof x === 'string' ? sign * x.localeCompare(y) : sign * (x - y)
  })
}

// "Whole period" or one month, as a compact dropdown.
function MonthPicker({ months, value, onChange }) {
  if (months.length < 2) return null
  return (
    <label className="flex items-center gap-2 text-xs text-subtle">
      <span className="sr-only sm:not-sr-only">Show</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field h-8 pr-7 pl-2.5 text-[0.8125rem] text-heading"
        aria-label="Period shown in the table"
      >
        <option value="">Whole period</option>
        {months.map((m) => (
          <option key={m.value} value={m.value}>
            {m.label}
          </option>
        ))}
      </select>
    </label>
  )
}

// Every salon with customers, new and returning, each vs the same dates last year.
// Month picker (owner's choice, 4 Dec 2026): "Whole period" counts each customer once over the
// chosen dates; a single month gives exactly the old Looker page's column for that month.
// The ~50 rows arrive in one answer, so search, sort and paging happen here (display only;
// every number comes from the API).
export default function SalonsTable({ filters }) {
  const [sort, setSort] = useState({ by: 'customers', dir: 'desc' })
  const [search, setSearch] = useState('')
  const [offset, setOffset] = useState(0)
  const [chosenMonth, setChosenMonth] = useState('')

  const months = monthsBetween(filters.start_date, filters.end_date)
  // A month from an earlier date range no longer applies: back to the whole period
  const month = months.some((m) => m.value === chosenMonth) ? chosenMonth : ''
  const query = useSalonsSummary(month ? monthFilters(filters, month) : filters)

  // useMemo: only re-sort and re-filter when the data, sort or search change.
  const rows = useMemo(() => {
    const all = (query.data?.salons ?? []).map(flatten)
    const term = search.trim().toLowerCase()
    return sortRows(term ? all.filter((row) => row.salon.toLowerCase().includes(term)) : all, sort)
  }, [query.data, sort, search])

  const changeSort = (by, dir) => {
    setSort({ by, dir })
    setOffset(0)
  }
  const changeSearch = (text) => {
    setSearch(text)
    setOffset(0)
  }
  const changeMonth = (value) => {
    setChosenMonth(value)
    setOffset(0)
  }

  return (
    <ChartCard
      title="Salon by salon"
      subtitle={
        month
          ? `${months.find((m) => m.value === month).label}, each salon vs the same dates last year (vs LY)`
          : 'Whole period, each customer counted once, vs the same dates last year (vs LY)'
      }
      skeleton={<TableSkeleton />}
      query={query}
      isEmpty={(data) => data.salons.length === 0}
      emptyMessage="No salons for these filters."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <MonthPicker months={months} value={month} onChange={changeMonth} />
          <SearchInput value={search} onChange={changeSearch} placeholder="Search salons…" />
        </div>
      }
      flush
    >
      {() => (
        <DataTable
          columns={COLUMNS}
          rows={rows.slice(offset, offset + PAGE_SIZE)}
          rowKey={(row) => row.salon}
          sort={{ ...sort, onChange: changeSort }}
          paging={{ offset, limit: PAGE_SIZE, total: rows.length, onChange: setOffset }}
          showRank={sort.by === 'customers' && sort.dir === 'desc' && !search}
          isMuted={isNoSalon}
        />
      )}
    </ChartCard>
  )
}
