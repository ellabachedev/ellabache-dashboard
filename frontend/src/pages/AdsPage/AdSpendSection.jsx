import { lazy, Suspense } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import HeroMetric from '../../components/HeroMetric.jsx'
import NoteList from '../../components/NoteList.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { KpiSectionSkeleton } from '../../components/Skeleton.jsx'
import { ErrorBlock, LoadingBlock } from '../../components/StateViews.jsx'
import { formatChange, formatMoney } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { AD_HELP } from './metricHelp.js'
import OnlineAdsRow from './OnlineAdsRow.jsx'

// lazy: the chart library downloads separately, after the rest of the page shows.
const AdSpendChart = lazy(() => import('./AdSpendChart.jsx'))

// 1. Ad spend: all ad spend on a navy block (Google, Meta and salon local inside it) beside spend
// per month, then the online ads (Google + Meta) row that the returns below are based on.
export default function AdSpendSection({ spend }) {
  return (
    <section>
      <SectionTitle
        title="Ad spend"
        note="Everything we spent on ads (Google, Meta and salon local ads), compared with the same dates last year."
        tags={[SOURCE_TAG]}
      />
      <StaleWarning status={spend.data?.status} className="mb-2.5" />
      <NoteList notes={spend.data?.notes} className="mb-3" />
      {spend.isPending && <KpiSectionSkeleton />}
      {spend.isError && <ErrorBlock error={spend.error} onRetry={spend.refetch} />}
      {spend.data && (
        <>
          <div className="grid gap-4 xl:grid-cols-12">
            <HeroMetric
              className="xl:col-span-4"
              label="All ad spend"
              help={AD_HELP.all_ads}
              kpi={spend.data.kpis.all_ads}
              format={formatMoney}
              extras={['google', 'meta', 'salon_local'].map((key) => platformTile(key, spend.data.kpis[key]))}
            />
            <div className="min-w-0 xl:col-span-8">
              <ChartCard
                title="Spend per month"
                subtitle="Last 13 months"
                query={spend}
                isEmpty={(data) => data.months.every((m) => m.all_ads === 0)}
                emptyMessage="No ad spend in these dates."
              >
                {(data) => (
                  <Suspense fallback={<LoadingBlock height="h-64" />}>
                    <AdSpendChart months={data.months} />
                  </Suspense>
                )}
              </ChartCard>
            </div>
          </div>
          <OnlineAdsRow kpi={spend.data.kpis.total} />
        </>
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
