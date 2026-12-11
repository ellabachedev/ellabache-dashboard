import StaleWarning from '../../components/DataUpdated.jsx'
import KpiCard, { KpiGrid } from '../../components/KpiCard.jsx'
import NoteList from '../../components/NoteList.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { KpiCardsSkeleton } from '../../components/Skeleton.jsx'
import { ErrorBlock } from '../../components/StateViews.jsx'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { GA4_TAG, SHOPIFY_TAG } from '../EcommercePage/ecommerceConfig.js'
import { EFFICIENCY_CARDS } from './adsConfig.js'
import { EFFICIENCY_HELP } from './metricHelp.js'

const COLUMNS = 'grid-cols-2 xl:grid-cols-4'

// 2. Return on ad spend: what the Google Ads + Meta Ads spend brought back, four cards in one row.
export default function AdReturnSection({ query }) {
  const efficiency = query.data?.efficiency
  return (
    <section>
      <SectionTitle
        title="Return on ad spend"
        note="What the online ads (Google + Meta) brought back, compared with the same dates last year. Salon local ads are left out: they bring salon visits, not online sales."
        tags={[SHOPIFY_TAG, GA4_TAG, SOURCE_TAG]}
      />
      <StaleWarning status={query.data?.status} className="mb-2.5" />
      <NoteList notes={query.data?.notes} className="mb-3" />
      {query.isPending && <KpiCardsSkeleton count={4} className={COLUMNS} />}
      {query.isError && <ErrorBlock error={query.error} onRetry={query.refetch} />}
      {efficiency && (
        <KpiGrid className={COLUMNS}>
          {EFFICIENCY_CARDS.map((card, index) => (
            <KpiCard
              key={card.key}
              delay={index * 100}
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
      )}
    </section>
  )
}
