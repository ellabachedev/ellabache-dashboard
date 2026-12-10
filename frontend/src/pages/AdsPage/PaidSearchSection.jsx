import { lazy, Suspense } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import KpiCard, { KpiGrid } from '../../components/KpiCard.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { KpiCardsSkeleton } from '../../components/Skeleton.jsx'
import { ErrorBlock, LoadingBlock } from '../../components/StateViews.jsx'
import { formatMoney } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { GA4_TAG } from '../EcommercePage/ecommerceConfig.js'
import { CAMPAIGN_TYPES, PAID_SEARCH_CARDS } from './adsConfig.js'
import { PAID_SEARCH_HELP } from './metricHelp.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
// Colour dots matching the charts: brand = series 1, non-brand = series 2, no campaign name = dashed grey
const DOTS = ['bg-[var(--eb-chart-1)]', 'bg-[var(--eb-chart-2)]']
const UNKNOWN_DOT = 'border-2 border-dashed border-[var(--eb-subtle)] bg-[var(--eb-chart-muted)]'

const PaidSearchSalesChart = lazy(() => import('./PaidSearchSalesChart.jsx'))
const PaidSearchReturnChart = lazy(() => import('./PaidSearchReturnChart.jsx'))

// "Brand vs non-brand search" (Google Ads): for the chosen dates, sales, spend and return per $1
// side by side for brand and non-brand campaigns; then sales per month (stacked area) and return
// per $1 per month. Sales: Google Analytics; spend: Google Ads in BigQuery.
export default function PaidSearchSection({ query }) {
  const data = query.data
  return (
    <section>
      <SectionTitle
        title="Brand vs non-brand search"
        note="Google Ads split into brand searches (people looking for Ella Baché) and all other ads, compared with the same dates last year."
        tags={[GA4_TAG, SOURCE_TAG]}
      />
      <StaleWarning status={data?.status} className="mb-2.5" />
      {query.isError && <ErrorBlock error={query.error} onRetry={query.refetch} />}

      <div className="grid gap-4 xl:grid-cols-2">
        {CAMPAIGN_TYPES.map((type, column) => (
          <div key={type.key} className="min-w-0">
            <div className="mb-2 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
              {/* Same colour dot as this type's line in the charts below */}
              <h3 className="inline-flex items-center gap-2 text-[15px] font-semibold text-heading">
                <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${DOTS[column]}`} />
                {type.label}
              </h3>
              <span className="text-xs text-subtle">{type.note}</span>
            </div>
            {query.isPending ? (
              <KpiCardsSkeleton count={3} className="grid-cols-2 sm:grid-cols-3" />
            ) : (
              data && (
                <KpiGrid className="grid-cols-2 sm:grid-cols-3">
                  {PAID_SEARCH_CARDS.map((card, index) => (
                    <KpiCard
                      key={card.key}
                      delay={column * 180 + index * 60}
                      label={card.label}
                      help={PAID_SEARCH_HELP[`${type.key}_${card.key}`]}
                      kpi={data.totals.find((t) => t.campaign_type === type.key)[card.key]}
                      format={card.format}
                      icon={card.icon}
                      tone={card.tone}
                    />
                  ))}
                </KpiGrid>
              )
            )}
          </div>
        ))}
      </div>
      {data && data.unknown_sales.value > 0 && (
        <p className="mt-3 flex items-start gap-2 text-xs text-body">
          <span aria-hidden="true" className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${UNKNOWN_DOT}`} />
          <span>
            <span className="font-semibold text-heading">
              No campaign name: {formatMoney(data.unknown_sales.value)}
            </span>{' '}
            of sales from Google Ads clicks that Google Analytics could not link to a campaign (not counted in either
            side).
          </span>
        </p>
      )}

      {!query.isError && (
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <ChartCard
            title="Sales per month"
            subtitle="Online sales from Google Ads clicks, brand vs non-brand"
            query={query}
            isEmpty={(d) => d.months.length === 0}
            emptyMessage="No Google Ads sales in these months."
          >
            {(d) => (
              <Suspense fallback={<LoadingBlock height="h-64" />}>
                <PaidSearchSalesChart months={d.months} />
              </Suspense>
            )}
          </ChartCard>
          <ChartCard
            title="Return per $1 of ads, per month"
            subtitle="Sales ÷ ad spend; below $1 the ads brought back less than they cost"
            query={query}
            isEmpty={(d) => d.months.length === 0}
            emptyMessage="No Google Ads spend in these months."
          >
            {(d) => (
              <Suspense fallback={<LoadingBlock height="h-64" />}>
                <PaidSearchReturnChart months={d.months} />
              </Suspense>
            )}
          </ChartCard>
        </div>
      )}
    </section>
  )
}
