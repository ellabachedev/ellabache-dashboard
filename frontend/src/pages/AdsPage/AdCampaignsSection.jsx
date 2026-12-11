import { lazy, Suspense, useState } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import ChangeChip from '../../components/ChangeChip.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import DataTable from '../../components/DataTable.jsx'
import SearchInput from '../../components/SearchInput.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { TableSkeleton } from '../../components/Skeleton.jsx'
import { LoadingBlock } from '../../components/StateViews.jsx'
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js'
import { formatMoney, formatMoneyWhole } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { GA4_TAG } from '../EcommercePage/ecommerceConfig.js'
import CampaignTotals from './CampaignTotals.jsx'
import { CAMPAIGN_FLAGS, PLATFORM_OPTIONS, PLATFORMS } from './adsConfig.js'
import { useAdCampaigns } from './useAds.js'

const PAGE_SIZE = 15
// The chart shows every campaign at once (the API's largest page); there are usually 10–30.
const CHART_LIMIT = 100
// lazy: the chart library downloads separately, after the rest of the page shows.
const CampaignScatterChart = lazy(() => import('./CampaignScatterChart.jsx'))
const money = (value) => (value === null || value === undefined ? '—' : formatMoneyWhole(value))
const perDollar = (value) => (value === null || value === undefined ? '—' : formatMoney(value))

// Small pill with the warning in plain words; the hover text says what it means.
function FlagPill({ flag }) {
  const info = CAMPAIGN_FLAGS[flag]
  if (!info) return <span className="text-subtle">—</span>
  const look = info.warn ? 'bg-warning-subtle text-warning-ink' : 'bg-raised text-subtle'
  return (
    <span
      title={info.hint}
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${look}`}
    >
      {info.label}
    </span>
  )
}

// Campaign name (cut short, full name on hover) with its platform and type underneath.
function CampaignCell({ row }) {
  return (
    <span className="block max-w-[15rem] xl:max-w-[17rem]">
      <span className="block truncate" title={row.name}>
        {row.name}
      </span>
      <span className="block text-xs font-normal text-subtle">
        {PLATFORMS[row.platform]} · {row.type_label}
      </span>
    </span>
  )
}

const COLUMNS = [
  { key: 'name', label: 'Campaign', sortable: true, render: (row) => <CampaignCell row={row} /> },
  { key: 'spend', label: 'Spend', numeric: true, sortable: true, bar: true, format: money },
  {
    key: 'sales',
    label: 'Sales (GA4)',
    numeric: true,
    sortable: true,
    // "≈": Meta sales shared between campaigns of the same type, by spend
    render: (row) => (
      <span title={row.sales_estimated ? 'Estimate: shared with similar campaigns by spend' : undefined}>
        {row.sales_estimated ? '≈ ' : ''}
        {money(row.sales)}
      </span>
    ),
  },
  {
    key: 'return_per_dollar',
    label: 'Return per $1',
    numeric: true,
    sortable: true,
    render: (row) => (
      <span className="flex flex-col items-end">
        <span>{perDollar(row.return_per_dollar)}</span>
        {row.return.previous !== null && <ChangeChip change={row.return.change} compact />}
      </span>
    ),
  },
  { key: 'platform_sales', label: 'Platform says', numeric: true, sortable: true, format: money },
  { key: 'flag', label: 'Check', render: (row) => <FlagPill flag={row.flag} /> },
]

// Flat values for the table (bars and sorting read plain numbers); return keeps its year change.
const toTableRow = (row) => ({
  ...row,
  spend: row.spend.value,
  sales: row.sales.value,
  return_per_dollar: row.return_per_dollar.value,
  return: row.return_per_dollar,
})

// "Campaigns": every Google Ads and Meta Ads campaign that spent or sold in the dates, with fair
// sales (Google Analytics), what the platform itself claims, and a plain-word warning.
export default function AdCampaignsSection({ filters }) {
  const [offset, setOffset] = useState(0)
  const [sort, setSort] = useState({ by: 'spend', dir: 'desc' })
  const [platform, setPlatform] = useState('all')
  const [searchText, setSearchText] = useState('')
  const search = useDebouncedValue(searchText.trim())

  // Back to page 1 whenever the dates, sort or search change
  const inputs = `${JSON.stringify(filters)}|${sort.by}|${sort.dir}|${search}|${platform}`
  const [inputsSeen, setInputsSeen] = useState(inputs)
  if (inputsSeen !== inputs) {
    setInputsSeen(inputs)
    setOffset(0)
  }

  const query = useAdCampaigns(filters, {
    limit: PAGE_SIZE,
    offset,
    sortBy: sort.by,
    sortDir: sort.dir,
    search,
    platform,
  })
  const data = query.data
  // Same campaigns as the table, all on one page (no search), for the chart
  const chartQuery = useAdCampaigns(filters, {
    limit: CHART_LIMIT,
    offset: 0,
    sortBy: 'spend',
    sortDir: 'desc',
    search: '',
    platform,
  })

  return (
    <section>
      <SectionTitle
        title="Campaigns"
        note="Each Google Ads, Meta Ads and salon local ads campaign: what we spent, the sales it brought, and what the platform claims."
        tags={[GA4_TAG, SOURCE_TAG]}
      >
        <SegmentedControl label="Platform" options={PLATFORM_OPTIONS} value={platform} onChange={setPlatform} />
      </SectionTitle>
      <StaleWarning status={data?.status} className="mb-2.5" />
      <div className="mb-4">
        <ChartCard
          title="Spend vs return, per campaign"
          subtitle={
            chartQuery.data && chartQuery.data.total_rows > CHART_LIMIT
              ? `Top ${CHART_LIMIT} by spend · dots under the dashed line lost money`
              : 'One dot per campaign · dots under the dashed line lost money'
          }
          query={chartQuery}
          isEmpty={(d) => !d.rows.some((r) => r.spend.value > 0)}
          emptyMessage="No ad spend on this platform in these dates."
        >
          {(d) => (
            <Suspense fallback={<LoadingBlock height="h-64" />}>
              <CampaignScatterChart rows={d.rows} />
            </Suspense>
          )}
        </ChartCard>
      </div>
      <ChartCard
        title="All campaigns"
        subtitle="Click a column to sort · ≈ = estimate"
        skeleton={<TableSkeleton />}
        query={query}
        isEmpty={(d) => d.total_rows === 0}
        emptyMessage={search ? `No campaigns match “${search}”.` : 'No ad spend on this platform in these dates.'}
        actions={<SearchInput value={searchText} onChange={setSearchText} placeholder="Search campaigns" />}
        flush
      >
        {(d) => (
          <>
            <DataTable
              columns={COLUMNS}
              rows={d.rows.map(toTableRow)}
              rowKey={(row) => `${row.platform}-${row.campaign_id}`}
              showRank={sort.by === 'spend' && sort.dir === 'desc' && !search}
              sort={{ by: sort.by, dir: sort.dir, onChange: (by, dir) => setSort({ by, dir }) }}
              paging={{ offset, limit: PAGE_SIZE, total: d.total_rows, onChange: setOffset }}
            />
            <CampaignTotals totals={d.totals} />
          </>
        )}
      </ChartCard>
    </section>
  )
}
