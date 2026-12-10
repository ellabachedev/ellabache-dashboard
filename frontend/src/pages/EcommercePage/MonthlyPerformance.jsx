import { lazy, Suspense } from 'react'
import ChangeChip from '../../components/ChangeChip.jsx'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { LoadingBlock } from '../../components/StateViews.jsx'
import { formatMonth } from '../../utils/format.js'
import { PERFORMANCE_METRICS, SHOPIFY_TAG } from './ecommerceConfig.js'
import YearLegend from './YearLegend.jsx'

// lazy: the chart library downloads separately, after the rest of the page shows.
const PerformanceChart = lazy(() => import('./PerformanceChart.jsx'))

// "Month by month": three Shopify charts (orders, average order value, conversion rate),
// each with one line per year. Each panel opens with the latest full month vs the same month last
// year (worked out in the backend).
export default function MonthlyPerformance({ query }) {
  const years = query.data?.years ?? []
  return (
    <section>
      <SectionTitle title="Month by month" tags={[SHOPIFY_TAG]} />
      <StaleWarning status={query.data?.status} className="mb-2.5" />
      {/* One legend for all four charts */}
      <YearLegend years={years} />
      {/* 3 in a row on wide screens; on tablets 2 columns and the last one spans both */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {PERFORMANCE_METRICS.map((metric, i) => (
          <div
            key={metric.key}
            className={`min-w-0 ${i === PERFORMANCE_METRICS.length - 1 ? 'md:col-span-2 xl:col-span-1' : ''}`}
          >
            <ChartCard
              title={metric.label}
              query={query}
              isEmpty={(data) => data.years.every((y) => y.months.length === 0)}
              emptyMessage="No online store data for these years."
            >
              {(data) => (
                <>
                  <Highlight highlight={data.highlights.find((h) => h.metric === metric.key)} metric={metric} />
                  <Suspense fallback={<LoadingBlock height="h-56" />}>
                    <PerformanceChart years={data.years} metric={metric} />
                  </Suspense>
                </>
              )}
            </ChartCard>
          </div>
        ))}
      </div>
    </section>
  )
}

// "Nov 2026  $704.85K  ▼ −12.2% vs $802.64K last year": the latest full month, from the API.
function Highlight({ highlight, metric }) {
  if (!highlight) return null
  const { value } = highlight
  return (
    <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="text-xs font-medium text-subtle">{formatMonth(highlight.month)}</span>
      <span className="font-display text-xl font-bold tracking-[-0.015em] text-heading">
        {metric.format(value.value)}
      </span>
      <ChangeChip change={value.change} previousText={metric.format(value.previous)} formatRate={metric.formatRate} />
    </div>
  )
}
