import { lazy, Suspense } from 'react'
import ChangeChip from '../../components/ChangeChip.jsx'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import InfoLabel from '../../components/InfoLabel.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { LoadingBlock } from '../../components/StateViews.jsx'
import { formatCount, formatMonth } from '../../utils/format.js'
import { GA4_TAG } from '../EcommercePage/ecommerceConfig.js'
import { TRAFFIC_VISITS_HELP } from '../EcommercePage/metricHelp.js'
import YearLegend from '../EcommercePage/YearLegend.jsx'

// lazy: the chart library downloads separately, after the rest of the page shows.
const PerformanceChart = lazy(() => import('../EcommercePage/PerformanceChart.jsx'))

// What the chart draws: the `sessions` field of each month, whole numbers.
const SESSIONS = { key: 'sessions', label: 'Visits', format: formatCount, axis: formatCount }

// "Visits per month": website visits (Google Analytics), Australia or all countries, one line per year, like
// Looker's "Sessions" chart. Opens with the latest full month vs the same month last year.
export default function SessionsSection({ query, country }) {
  return (
    <section>
      <SectionTitle title="Visits per month" tags={[GA4_TAG]} />
      <StaleWarning status={query.data?.status} className="mb-2.5" />
      <ChartCard
        title={<InfoLabel label="Website visits (sessions)" help={TRAFFIC_VISITS_HELP} />}
        subtitle={
          country === 'all'
            ? 'All countries, one line per year (includes overseas bot traffic since May 2026)'
            : 'Visitors in Australia, one line per year (overseas visits, mostly bots, left out)'
        }
        query={query}
        isEmpty={(data) => data.years.every((y) => y.months.length === 0)}
        emptyMessage="No website visits for these years."
      >
        {(data) => (
          <>
            <Highlight data={data} />
            <YearLegend years={data.years} />
            <Suspense fallback={<LoadingBlock height="h-56" />}>
              <PerformanceChart years={data.years} metric={SESSIONS} />
            </Suspense>
          </>
        )}
      </ChartCard>
    </section>
  )
}

// "Nov 2026  146K  ▲ +30.8% vs 111.6K last year": the latest full month, worked out in the backend.
function Highlight({ data }) {
  const { highlight } = data
  if (highlight.value === null) return null
  return (
    <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="text-xs font-medium text-subtle">{formatMonth(data.highlight_month)}</span>
      <span className="font-display text-xl font-bold tracking-[-0.015em] text-heading">
        {formatCount(highlight.value)}
      </span>
      <ChangeChip change={highlight.change} previousText={formatCount(highlight.previous)} />
    </div>
  )
}
