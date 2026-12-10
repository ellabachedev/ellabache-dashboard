import { lazy, Suspense } from 'react'
import { useSalesMonthly } from '../hooks/useSalesQueries.js'
import { formatMoney, formatMoneyAxis, formatMonth } from '../utils/format.js'
import { SOURCE_TAG } from '../utils/salesPageConfig.js'
import ChartCard from './ChartCard.jsx'
import SectionTitle from './SectionTitle.jsx'
import { LoadingBlock } from './StateViews.jsx'

// lazy: the chart library downloads separately, only when a chart is shown.
const MonthlyTrendChart = lazy(() => import('./MonthlyTrendChart.jsx'))

// "Sales per month" on a sales page: the last 13 months up to the page's end date (whatever the
// start date), each month against the same month last year. A month only partly covered (hollow
// point) is compared with the same days last year. page: 'products' | 'treatments';
// label: the measure, e.g. "Product sales".
export default function SalesMonthlyTrend({ page, filters, label }) {
  const query = useSalesMonthly(page, filters)
  const months = query.data?.months ?? []
  const range = months.length ? `${formatMonth(months[0].month)} – ${formatMonth(months[months.length - 1].month)}` : ''

  return (
    <section>
      <SectionTitle
        title="Month by month"
        note="Last 13 months against the same month last year. A month still running (hollow point) is compared with the same days last year."
        tags={[SOURCE_TAG]}
      />
      <ChartCard
        title={`${label} per month`}
        subtitle={range}
        query={query}
        isEmpty={(data) => data.months.every((m) => !m.revenue.value && !m.revenue.previous)}
        emptyMessage="No sales in these months."
      >
        {(data) => (
          <Suspense fallback={<LoadingBlock height="h-64" />}>
            <MonthlyTrendChart
              months={data.months}
              measure="revenue"
              label={label}
              format={formatMoney}
              axisFormat={formatMoneyAxis}
            />
          </Suspense>
        )}
      </ChartCard>
    </section>
  )
}
