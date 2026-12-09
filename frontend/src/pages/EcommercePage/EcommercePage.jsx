import { lazy, Suspense } from 'react'
import BarList from '../../components/BarList.jsx'
import ChartCard from '../../components/ChartCard.jsx'
import FilterBar from '../../components/FilterBar.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { BarListSkeleton, TableSkeleton } from '../../components/Skeleton.jsx'
import { LoadingBlock } from '../../components/StateViews.jsx'
import { useFilters } from '../../hooks/useFilters.js'
import { toIsoDate } from '../../utils/dates.js'
import { formatCount } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import ChannelTable from './ChannelTable.jsx'
import {
  AD_CARDS,
  BOOKING_CARDS,
  DEFAULT_PRESET,
  GA4_TAG,
  SHOPIFY_TAG,
  STORE_CARDS,
} from './ecommerceConfig.js'
import KpiSection from './KpiSection.jsx'
import { AD_HELP, BOOKING_HELP, STORE_HELP } from './metricHelp.js'
import { useAdSpend, useBookings, useChannels, useStore } from './useEcommerce.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
const AdSpendChart = lazy(() => import('./AdSpendChart.jsx'))

// Online – Ecommerce channels: the online store (Shopify), where visitors come from and online
// bookings (Google Analytics), and what we spend on ads (BigQuery). Each section loads on its own.
export default function EcommercePage() {
  const { filters, setDateRange, clearChoices } = useFilters([], { defaultPreset: DEFAULT_PRESET })
  const store = useStore(filters)
  const channels = useChannels(filters)
  const bookings = useBookings(filters)
  const adSpend = useAdSpend(filters)
  // Every section uses the same dates; take them from whichever answered first.
  const first = [store, adSpend, channels, bookings].find((q) => q.data)?.data
  const period = first?.period

  return (
    <>
      <PageHeader
        section="Online"
        title="Ecommerce channels"
        subtitle="How the online store is doing, where visitors come from, online bookings and ad spend."
        meta={
          <PeriodSummary
            period={period}
            status={first?.status}
            toDate={Boolean(period) && period.requested_end_date >= toIsoDate(new Date())}
          />
        }
      />

      <div className="space-y-10">
        <Reveal step={0}>
          <FilterBar filters={filters} fields={[]} onDateChange={setDateRange} onClear={clearChoices} />
        </Reveal>

        <Reveal step={1}>
          <KpiSection
            title="Online store"
            note="Shopify’s own numbers, compared with the same dates last year."
            tags={[SHOPIFY_TAG]}
            query={store}
            cards={STORE_CARDS}
            help={STORE_HELP}
            columns="grid-cols-2 lg:grid-cols-5"
          />
        </Reveal>

        <Reveal step={2}>
          <section>
            <SectionTitle
              title="Where visitors come from"
              note="Website visits, orders and online bookings per channel."
              tags={[GA4_TAG]}
            />
            <ChartCard
              title="Channels"
              subtitle="Google Analytics misses some orders and bookings: compare channels, don’t add them up"
              query={channels}
              flush
              skeleton={<TableSkeleton rows={8} />}
              isEmpty={(data) => data.rows.length === 0}
              emptyMessage="No visits in these dates."
            >
              {(data) => <ChannelTable rows={data.rows} />}
            </ChartCard>
          </section>
        </Reveal>

        <Reveal step={3}>
          <KpiSection
            title="Online treatment bookings"
            note="The booking widget, from “Book now” to booked."
            tags={[GA4_TAG]}
            query={bookings}
            cards={BOOKING_CARDS}
            help={BOOKING_HELP}
            columns="grid-cols-2 lg:grid-cols-3"
          >
            <div className="mt-4">
              <ChartCard
                title="Booking steps"
                subtitle="Each step against “Book now” clicks; some people start from other buttons, so a step can pass 100%"
                query={bookings}
                skeleton={<BarListSkeleton rows={6} />}
                isEmpty={(data) => data.steps.every((s) => s.count === 0)}
                emptyMessage="No booking activity in these dates."
              >
                {(data) => (
                  <BarList
                    bars={data.steps.map((s) => ({ label: s.label, value: s.count, share: s.share_of_clicks }))}
                    format={formatCount}
                    nameLabel="Step"
                    valueLabel="Count"
                    shareLabel="Of clicks"
                  />
                )}
              </ChartCard>
            </div>
          </KpiSection>
        </Reveal>

        <Reveal step={4}>
          <KpiSection
            title="Ad spend"
            note="Google Ads and Meta Ads, compared with the same dates last year."
            tags={[SOURCE_TAG]}
            query={adSpend}
            cards={AD_CARDS}
            help={AD_HELP}
            columns="grid-cols-2 lg:grid-cols-3"
          >
            <div className="mt-4">
              <ChartCard
                title="Spend per month"
                subtitle="Google Ads and Meta Ads"
                query={adSpend}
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
          </KpiSection>
        </Reveal>
      </div>
    </>
  )
}
