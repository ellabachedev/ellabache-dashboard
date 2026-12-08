import { useMemo, useState } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import DataTable from '../../components/DataTable.jsx'
import { TableSkeleton } from '../../components/Skeleton.jsx'
import { formatCount, formatMoney } from '../../utils/format.js'
import { sortRows } from '../../utils/sortRows.js'
import ProductThumb from './ProductThumb.jsx'

const PAGE_SIZE = 15

// Table money: whole dollars (CLAUDE.md), e.g. $98,000
const money = (value) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 })

const COLUMNS = [
  // Product photo (from the gift list); the title is the next column
  { key: 'image', label: 'Image', format: (cell) => <ProductThumb url={cell.url} title={cell.title} /> },
  { key: 'title', label: 'Gift product', sortable: true },
  { key: 'sku', label: 'SKU', sortable: true },
  { key: 'gift_type', label: 'Type', sortable: true },
  { key: 'units', label: 'Units given', numeric: true, format: formatCount, bar: true, sortable: true },
  { key: 'orders', label: 'Orders', numeric: true, format: formatCount, sortable: true },
  { key: 'sales', label: 'Order sales', numeric: true, format: money, sortable: true },
  { key: 'aov', label: 'AOV', numeric: true, format: formatMoney, sortable: true },
]

// Every gift product: units given and the orders that got it. The ~20 rows arrive in one answer,
// so sorting and paging happen here (display only; every number comes from the API).
export default function GiftProductsTable({ query }) {
  const [sort, setSort] = useState({ by: 'units', dir: 'desc' })
  const [offset, setOffset] = useState(0)
  // Each row gets an `image` cell holding the photo link and the name (for its alt text)
  const rows = useMemo(
    () =>
      sortRows(
        (query.data?.products ?? []).map((p) => ({ ...p, image: { url: p.image_url, title: p.title } })),
        sort,
      ),
    [query.data, sort],
  )

  return (
    <ChartCard
      title="Gift products"
      subtitle="Order sales = value of the orders that got this gift (an order with two gifts counts for both)"
      skeleton={<TableSkeleton />}
      query={query}
      isEmpty={(data) => data.products.length === 0}
      emptyMessage="No gifts were given in these dates."
      flush
    >
      {() => (
        <DataTable
          columns={COLUMNS}
          rows={rows.slice(offset, offset + PAGE_SIZE)}
          rowKey={(row) => row.sku}
          sort={{
            ...sort,
            onChange: (by, dir) => {
              setSort({ by, dir })
              setOffset(0)
            },
          }}
          paging={{ offset, limit: PAGE_SIZE, total: rows.length, onChange: setOffset }}
          showRank={sort.by === 'units' && sort.dir === 'desc'}
        />
      )}
    </ChartCard>
  )
}
