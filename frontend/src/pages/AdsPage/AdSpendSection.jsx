import { lazy, Suspense } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import HeroMetric from '../../components/HeroMetric.jsx'
import KpiCard, { KpiGrid } from '../../components/KpiCard.jsx'
import NoteList from '../../components/NoteList.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { KpiCardsSkeleton, KpiSectionSkeleton } from '../../components/Skeleton.jsx'
import { ErrorBlock, LoadingBlock } from '../../components/StateViews.jsx'
import { formatChange, formatMoney } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { EFFICIENCY_CARDS } from './adsConfig.js'
import { AD_HELP, EFFICIENCY_HELP } from './metricHelp.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
const AdSpendChart = lazy(() => import('./AdSpendChart.jsx'))

// Ad spend: total spend on a navy block (Google and Meta inside it), beside a 2 × 2 grid of what
// the spend brought back; then spend per month. Same layout as the sales pages (hero 4/12 + grid 8/12).
export default function AdSpendSection({ spend, efficiency }) {
  return (
    <section>
      <SectionTitle
        title="Ad spend"
        note="Google Ads and Meta Ads, and what that spend brought back, compared with the same dates last year."
        tags={[SOURCE_TAG]}
      />
      <StaleWarning status={spend.data?.status} className="mb-2.5" />
      <NoteList notes={[...(spend.data?.notes ?? []), ...(efficiency.data?.notes ?? [])]} className="mb-3" />
      {spend.isPending && <KpiSectionSkeleton />}
      {spend.isError && <ErrorBlock error={spend.error} onRetry={spend.refetch} />}
      {spend.data && (
        <div className="grid gap-4 xl:grid-cols-12">
          <HeroMetric
            className="xl:col-span-4"
            label="Total ad spend"
            help={AD_HELP.total}
            kpi={spend.data.kpis.total}
            format={formatMoney}
            extras={['google', 'meta'].map((key) => platformTile(key, spend.data.kpis[key]))}
          />
          <EfficiencyGrid query={efficiency} />
        </div>
      )}
      {!spend.isError && (
        <div className="mt-4">
          <ChartCard
            title="Spend per month"
            subtitle="Google Ads and Meta Ads, last 13 months"
            query={spend}
            isEmpty={(data) => data.months.every((m) => m.total === 0)}
            emptyMessage="No ad spend in these dates."
          >
            {(data) => (
              <Suspense fallback={<LoadingBlock height="h-64" />}>
                <AdSpendChart months={data.months} />
              </Suspense>
            )}
          </ChartCard>
        </div>
      )}
    </section>
  )
}

// One see-through tile inside the navy block, e.g. "Google Ads $23.38K −33.8% vs last year".
function platformTile(key, kpi) {
  return {
    label: AD_HELP[key].term,
    help: AD_HELP[key],
    value: formatMoney(kpi.value),
    note: kpi.change === null ? null : `${formatChange(kpi.change)} vs last year`,
  }
}

function EfficiencyGrid({ query }) {
  const columns = 'grid-cols-2 xl:col-span-8'
  if (query.isPending) return <KpiCardsSkeleton count={4} className={columns} />
  const efficiency = query.data?.efficiency
  if (!efficiency) return null
  return (
    <KpiGrid className={columns}>
      {EFFICIENCY_CARDS.map((card, index) => (
        <KpiCard
          key={card.key}
          delay={150 + index * 120}
          label={card.label}
          help={EFFICIENCY_HELP[card.key]}
          kpi={efficiency[card.key]}
          format={card.format}
          lowerIsBetter={card.lowerIsBetter}
          icon={card.icon}
          tone={card.tone}
        />
      ))}
    </KpiGrid>
  )
}
