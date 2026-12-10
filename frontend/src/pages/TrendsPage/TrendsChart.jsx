import { lazy, Suspense, useState } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import { LoadingBlock } from '../../components/StateViews.jsx'
import { CHART_MEASURES } from '../../utils/chartMeasures.js'
import { formatMonth } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
const MonthlyTrendChart = lazy(() => import('../../components/MonthlyTrendChart.jsx'))

// One line chart with a Total / New / Returning switch, the same as the Salons YoY page.
// Part months are drawn as hollow points, compared with the same days last year (so a few days
// in progress don't look like a drop).
export default function TrendsChart({ query, months, channelLabel }) {
  const [measure, setMeasure] = useState('customers')
  const { title } = CHART_MEASURES.find((m) => m.value === measure)
  const range = months.length ? `${formatMonth(months[0].month)} – ${formatMonth(months[months.length - 1].month)}` : ''

  return (
    <section>
      <SectionTitle
        title="Month by month"
        note="The last 13 months, each against the same month last year."
        tags={[SOURCE_TAG]}
      />
      <ChartCard
        // "…, all channels" / "…, salons" / "…, Shopify" (a brand name keeps its capital)
        title={`${title} per month, ${channelLabel === 'Shopify' ? channelLabel : channelLabel.toLowerCase()}`}
        subtitle={range}
        query={query}
        isEmpty={() => months.length === 0}
        actions={<SegmentedControl label="Measure" options={CHART_MEASURES} value={measure} onChange={setMeasure} />}
      >
        {() => (
          <Suspense fallback={<LoadingBlock height="h-64" />}>
            <MonthlyTrendChart months={months} measure={measure} label={title} />
          </Suspense>
        )}
      </ChartCard>
    </section>
  )
}
