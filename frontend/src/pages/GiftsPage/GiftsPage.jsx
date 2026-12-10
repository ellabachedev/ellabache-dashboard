import { Gift } from 'lucide-react'
import { lazy, Suspense } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import FilterBar from '../../components/FilterBar.jsx'
import NoteList from '../../components/NoteList.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { LoadingBlock } from '../../components/StateViews.jsx'
import { useFilters } from '../../hooks/useFilters.js'
import { toIsoDate } from '../../utils/dates.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import GiftKpis from './GiftKpis.jsx'
import GiftProductsTable from './GiftProductsTable.jsx'
import OffersTable from './OffersTable.jsx'
import TopGiftsChart from './TopGiftsChart.jsx'
import { useGifts } from './useGifts.js'

// The offers, their names and on/off come from the BOGOS app (read-only)
const BOGOS_TAG = { label: 'BOGOS', icon: Gift }

// lazy: the chart library downloads separately, after the rest of the page shows.
const GiftDailyChart = lazy(() => import('./GiftDailyChart.jsx'))

// A period that runs up to today is still filling in, so it is labelled "to date" (CLAUDE.md rule).
const isToDate = (period) => Boolean(period) && period.requested_end_date >= toIsoDate(new Date())

// The one filter on this page (Shopify orders have no salon or state): the gift type.
const FILTER_FIELDS = [{ name: 'gift_type', label: 'Gift type' }]
const FILTER_OPTIONS = { gift_type: ['Bonus Mini', 'GWP'] }

// Gift products (owner's choice, 8 Dec 2026): BOGOS free gifts (Bonus Mini, GWP) on Shopify orders.
// The numbers come from the orders in BigQuery; the offers (names, on/off) from the BOGOS API (read-only).
export default function GiftsPage() {
  // Opens on the last 30 days; the gift type choice is kept in the address (?gift_type=GWP)
  const { filters, setFilter, setDateRange, clearChoices } = useFilters(['gift_type'], { defaultPreset: 'last-30' })
  const query = useGifts(filters)
  const period = query.data?.period

  return (
    <>
      <PageHeader
        section="Sales"
        title="Gift product performance"
        meta={<PeriodSummary period={period} status={query.data?.status} toDate={isToDate(period)} />}
      />

      <div className="space-y-10">
        <Reveal step={0}>
          <FilterBar
            filters={filters}
            fields={FILTER_FIELDS}
            options={FILTER_OPTIONS}
            onFilterChange={setFilter}
            onDateChange={setDateRange}
            onClear={clearChoices}
          />
          <StaleWarning status={query.data?.status} className="mt-2.5" />
          <NoteList notes={query.data?.notes} className="mt-2.5" />
        </Reveal>
        <Reveal step={1}>
          <GiftKpis query={query} giftTypes={filters.gift_type} />
        </Reveal>
        <Reveal step={2}>
          <section>
            <SectionTitle
              title="Offers"
              note="Each BOGOS gift offer, whether it is active, and what the orders with its gifts spent."
              tags={[SOURCE_TAG, BOGOS_TAG]}
            />
            <div className="space-y-4">
              <OffersTable filters={filters} period={period} />
              <ChartCard
                title="Orders per day"
                subtitle="With and without a free gift product (Bonus Mini or GWP), not gift cards"
                query={query}
                isEmpty={(data) => data.daily.every((d) => !d.gift_orders && !d.other_orders)}
                emptyMessage="No Shopify orders in these dates."
              >
                {(data) => (
                  <Suspense fallback={<LoadingBlock height="h-56" />}>
                    <GiftDailyChart days={data.daily} />
                  </Suspense>
                )}
              </ChartCard>
            </div>
          </section>
        </Reveal>
        <Reveal step={3}>
          <section>
            <SectionTitle title="Gift products" tags={[SOURCE_TAG]} />
            <div className="space-y-4">
              <TopGiftsChart query={query} />
              <GiftProductsTable query={query} />
            </div>
          </section>
        </Reveal>
      </div>
    </>
  )
}
