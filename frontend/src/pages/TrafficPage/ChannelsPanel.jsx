import { lazy, Suspense, useMemo, useState } from 'react'
import Button from '../../components/Button.jsx'
import ChartCard from '../../components/ChartCard.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import { LoadingBlock } from '../../components/StateViews.jsx'
import { isUnknownChannel } from '../EcommercePage/ecommerceConfig.js'
import { formatCount, formatMoney, formatMoneyAxis, formatMoneyShort, formatPercent } from '../../utils/format.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
const ChannelChart = lazy(() => import('./ChannelChart.jsx'))

// What the bars measure (key = field of each channel row in the API answer)
// format = bar labels and tooltip, axis = axis numbers; rate = needs enough visits to judge.
const MEASURES = [
  { value: 'sessions', label: 'Sessions', format: formatCount, axis: formatCount },
  { value: 'orders', label: 'Orders', format: formatCount, axis: formatCount },
  { value: 'revenue', label: 'Revenue', format: formatMoneyShort, axis: formatMoneyAxis },
  { value: 'bookings', label: 'Bookings', format: formatCount, axis: formatCount },
  {
    value: 'conversion_rate',
    label: 'Conversion',
    format: (v) => formatPercent(v, 2),
    axis: (v) => formatPercent(v, 1),
    rate: true,
  },
  { value: 'revenue_per_session', label: 'Value per visit', format: formatMoney, axis: formatMoney, rate: true },
]

// The chart opens on the biggest channels so the page stays compact; "Show all" lists every one.
const TOP_N = 8

// Rates from a handful of visits jump around, so small channels are left out of the rate views.
const MIN_SESSIONS_FOR_RATE = 200

const SUBTITLES = {
  sessions: 'Website visits per channel, against the same days last year',
  orders: 'Online orders Google Analytics could link to a channel',
  revenue: 'Online revenue Google Analytics could link to a channel',
  bookings: 'Online treatment bookings Google Analytics could link to a channel',
  conversion_rate: 'Share of visits that ended in an order',
  revenue_per_session: 'Sales ÷ visits: what one visit from each channel is worth',
}

// Channels as a bar chart with a switch for what the bars show (owner, 10 Dec 2026: charts, not a table).
export default function ChannelsPanel({ query }) {
  const [key, setKey] = useState('sessions')
  const [showAll, setShowAll] = useState(false)
  const measure = MEASURES.find((m) => m.value === key)
  // Biggest first for the chosen measure, untracked visits always last (display order only;
  // numbers come from the API). They are not a channel, so they never take a top spot.
  const rows = useMemo(
    () =>
      (query.data?.rows ?? [])
        .filter((r) => !measure.rate || r.sessions >= MIN_SESSIONS_FOR_RATE)
        .sort((a, b) => isUnknownChannel(a.channel) - isUnknownChannel(b.channel) || (b[key] ?? 0) - (a[key] ?? 0)),
    [query.data, key, measure],
  )
  const average = query.data?.total_conversion_rate
  // Top channels, plus the untracked row at the bottom so its size is never hidden
  const shown = useMemo(() => {
    if (showAll) return rows
    const known = rows.filter((r) => !isUnknownChannel(r.channel))
    return [...known.slice(0, TOP_N), ...rows.filter((r) => isUnknownChannel(r.channel))]
  }, [rows, showAll])

  return (
    <ChartCard
      title="Channels"
      subtitle={subtitle(key, average)}
      query={query}
      isEmpty={(data) => data.rows.length === 0}
      emptyMessage="No visits in these dates."
      actions={<SegmentedControl label="Measure" options={MEASURES} value={key} onChange={setKey} />}
    >
      {() => (
        <>
          {key === 'sessions' && (
            <div className="mb-2 flex flex-wrap gap-2 text-xs text-body" aria-hidden="true">
              <span className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--eb-chart-1)]" /> These dates
              </span>
              <span className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--eb-chart-1)] opacity-30" /> Same days last year
              </span>
            </div>
          )}
          <Suspense fallback={<LoadingBlock height="h-72" />}>
            <ChannelChart rows={shown} measure={measure} />
          </Suspense>
          {rows.length > shown.length || showAll ? (
            <div className="mt-3 flex justify-center">
              <Button variant="ghost" size="sm" onClick={() => setShowAll((open) => !open)}>
                {showAll ? `Show top ${TOP_N} only` : `Show all ${rows.length} channels`}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </ChartCard>
  )
}

// Panel subtitle: what the bars show, plus the site average for conversion and the small-channel rule.
function subtitle(key, average) {
  const extra =
    key === 'conversion_rate' && average != null
      ? ` (site average ${formatPercent(average, 2)}); channels under ${MIN_SESSIONS_FOR_RATE} visits left out`
      : key === 'revenue_per_session'
        ? `; channels under ${MIN_SESSIONS_FOR_RATE} visits left out`
        : ''
  return `${SUBTITLES[key]}${extra}. Hover a bar for all numbers.`
}
