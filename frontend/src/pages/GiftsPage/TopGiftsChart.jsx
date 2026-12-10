import { lazy, Suspense, useMemo, useState } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import { LoadingBlock } from '../../components/StateViews.jsx'

// lazy: the chart library downloads separately, after the rest of the page shows.
const GiftColumnsChart = lazy(() => import('./GiftColumnsChart.jsx'))

const TOP_N = 10

// What the columns measure (value = field of each product in the API answer)
const MEASURES = [
  { value: 'units', label: 'Units given' },
  { value: 'sales', label: 'Order sales' },
]

// Legend colours: the same chart colours as the columns (Bonus Mini = 1, GWP = 4)
const LEGEND = [
  { type: 'Bonus Mini', className: 'bg-[var(--eb-chart-1)]' },
  { type: 'GWP', className: 'bg-[var(--eb-chart-4)]' },
]

// Top 10 gift products as a vertical column chart (owner's choice, 8 Dec 2026), coloured by gift
// type, by units given or by order sales.
export default function TopGiftsChart({ query }) {
  const [measure, setMeasure] = useState('units')

  // useMemo: only re-rank when the data or the measure change (display only; numbers from the API)
  const top = useMemo(
    () => [...(query.data?.products ?? [])].sort((a, b) => b[measure] - a[measure]).slice(0, TOP_N),
    [query.data, measure],
  )

  return (
    <ChartCard
      title={`Top ${TOP_N} gift products`}
      subtitle={
        measure === 'sales'
          ? 'By the value of the orders that got each gift (an order with two gifts counts for both)'
          : 'By units given'
      }
      query={query}
      isEmpty={(data) => data.products.length === 0}
      emptyMessage="No gifts were given in these dates."
      actions={<SegmentedControl label="Measure" options={MEASURES} value={measure} onChange={setMeasure} />}
    >
      {() => (
        <>
          {/* Legend: colour per gift type; the tooltip also names the type */}
          <div className="mb-2 flex flex-wrap gap-2 text-xs text-body" aria-hidden="true">
            {LEGEND.map(({ type, className }) => (
              <span
                key={type}
                className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium"
              >
                <span className={`h-2.5 w-2.5 rounded-sm ${className}`} /> {type}
              </span>
            ))}
          </div>
          <Suspense fallback={<LoadingBlock height="h-72" />}>
            <GiftColumnsChart products={top} measure={measure} />
          </Suspense>
        </>
      )}
    </ChartCard>
  )
}
