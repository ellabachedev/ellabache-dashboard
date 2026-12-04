import { useState } from 'react'
import { useDebouncedValue } from '../hooks/useDebouncedValue.js'
import { useSalesItems } from '../hooks/useSalesQueries.js'
import { formatCount } from '../utils/format.js'
import ChartCard from './ChartCard.jsx'
import DataTable from './DataTable.jsx'
import SearchInput from './SearchInput.jsx'
import { SOURCE_TAG } from '../utils/salesPageConfig.js'
import SectionTitle from './SectionTitle.jsx'
import { TableSkeleton } from './Skeleton.jsx'

const PAGE_SIZE = 15

// Whole dollars in the table: cents add noise when comparing thousands of dollars.
const money = (value) =>
  value.toLocaleString('en-AU', {
    style: 'currency',
    currency: 'AUD',
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 0,
  })

// Ranked table of items (products or treatments) for a sales page: sort, search, paging.
// labels: { section, card, subtitle, item, orders, quantity, search, empty } (text shown on the page).
export default function ItemsTableSection({ page, filters, labels }) {
  const [offset, setOffset] = useState(0)
  const [sort, setSort] = useState({ by: 'revenue', dir: 'desc' })
  const [searchText, setSearchText] = useState('')
  const search = useDebouncedValue(searchText.trim())

  // Go back to page 1 whenever the filters, sort or search change
  // (React's "reset state when inputs change" pattern).
  const inputs = `${JSON.stringify(filters)}|${sort.by}|${sort.dir}|${search}`
  const [inputsSeen, setInputsSeen] = useState(inputs)
  if (inputsSeen !== inputs) {
    setInputsSeen(inputs)
    setOffset(0)
  }

  const query = useSalesItems(page, filters, {
    limit: PAGE_SIZE,
    offset,
    sortBy: sort.by,
    sortDir: sort.dir,
    search,
  })
  const columns = [
    { key: 'item_name', label: labels.item, sortable: true },
    { key: 'revenue', label: 'Sales', numeric: true, format: money, bar: true, sortable: true },
    { key: 'orders', label: labels.orders, numeric: true, format: formatCount, sortable: true },
    { key: 'quantity', label: labels.quantity, numeric: true, format: formatCount, sortable: true },
  ]

  return (
    <section>
      <SectionTitle title={labels.section} tags={[SOURCE_TAG]} />
      {/* No date chip: the page period is shown once, under the page title. */}
      <ChartCard
        title={labels.card}
        subtitle={labels.subtitle}
        skeleton={<TableSkeleton />}
        query={query}
        isEmpty={(data) => data.total_rows === 0}
        emptyMessage={search ? `No items match “${search}”.` : labels.empty}
        actions={<SearchInput value={searchText} onChange={setSearchText} placeholder={labels.search} />}
        flush
      >
        {(data) => (
          <DataTable
            columns={columns}
            rows={data.rows}
            showRank={sort.by === 'revenue' && sort.dir === 'desc' && !search}
            rowKey={(row, index) => `${row.item_name}-${index}`}
            sort={{ by: sort.by, dir: sort.dir, onChange: (by, dir) => setSort({ by, dir }) }}
            paging={{ offset, limit: PAGE_SIZE, total: data.total_rows, onChange: setOffset }}
          />
        )}
      </ChartCard>
    </section>
  )
}
