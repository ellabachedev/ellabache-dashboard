import { lazy, Suspense } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { LoadingBlock } from '../../components/StateViews.jsx'
import { formatMonth, formatPercent } from '../../utils/format.js'
import BookingChannels from './BookingChannels.jsx'
import { BOOKING_CARDS, GA4_TAG } from '../EcommercePage/ecommerceConfig.js'
import KpiSection from '../EcommercePage/KpiSection.jsx'
import { BOOKING_HELP } from '../EcommercePage/metricHelp.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
const BookingStepsChart = lazy(() => import('./BookingStepsChart.jsx'))
const BookNowButtonsChart = lazy(() => import('./BookNowButtonsChart.jsx'))
const BookingConversionChart = lazy(() => import('./BookingConversionChart.jsx'))

// Online bookings page sections (Google Analytics): score cards → booking conversion per month →
// where people drop out + which Book now button → by channel.
// bookings: the dates' booking steps; trends: months and channels (two API calls, two sources).
export default function BookingsSections({ bookings, trends }) {
  return (
    <>
      <KpiSection
        title="Booking summary"
        tags={[GA4_TAG]}
        query={bookings}
        cards={BOOKING_CARDS}
        help={BOOKING_HELP}
        columns="grid-cols-2 lg:grid-cols-3"
      />

      <section>
        <SectionTitle title="Booking conversion" tags={[GA4_TAG]} />
        <StaleWarning status={trends.data?.status} className="mb-2.5" />
        <ChartCard
          title="Booking conversion rate per month"
          subtitle="Bookings ÷ booking widget clicks, from July 2026 (first full month tracked)"
          query={trends}
          isEmpty={(data) => data.months.length === 0}
          emptyMessage="Bookings were first tracked in July 2026."
        >
          {(data) => (
            <>
              <Headline months={data.months} />
              <Suspense fallback={<LoadingBlock height="h-80" />}>
                <BookingConversionChart months={data.months} />
              </Suspense>
            </>
          )}
        </ChartCard>
      </section>

      <section>
        <SectionTitle title="How people book" tags={[GA4_TAG]} />
        {/* Wide screens: drop-out chart (3/5) beside the Book now buttons (2/5); stacked below that */}
        <div className="grid gap-4 xl:grid-cols-5">
          <div className="min-w-0 xl:col-span-3">
            <ChartCard
              title="Where people drop out"
              query={bookings}
              isEmpty={(data) => data.steps.every((s) => s.count === 0)}
              emptyMessage="No booking activity in these dates."
            >
              {(data) => (
                <Suspense fallback={<LoadingBlock height="h-64" />}>
                  <BookingStepsChart steps={data.steps} />
                </Suspense>
              )}
            </ChartCard>
          </div>
          <div className="min-w-0 xl:col-span-2">
            <ChartCard
              title="Which Book now button people use"
              subtitle="Clicks per button, and share of all Book now clicks"
              query={bookings}
              isEmpty={(data) => data.buttons.every((b) => b.clicks === 0)}
              emptyMessage="No Book now clicks in these dates."
            >
              {(data) => (
                <Suspense fallback={<LoadingBlock height="h-64" />}>
                  <BookNowButtonsChart buttons={data.buttons} />
                </Suspense>
              )}
            </ChartCard>
          </div>
        </div>
      </section>

      <section>
        <SectionTitle title="Bookings by channel" tags={[GA4_TAG]} />
        <BookingChannels query={trends} />
      </section>
    </>
  )
}

// Big number for the latest full month (the month in progress is left out).
function Headline({ months }) {
  const latest = months.filter((m) => !m.to_date).at(-1)
  if (!latest) return null
  return (
    <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="text-xs font-medium text-subtle">{formatMonth(latest.month)}</span>
      <span className="font-display text-3xl font-extrabold tracking-tight text-heading">
        {formatPercent(latest.booking_rate, 1)}
      </span>
      <span className="text-xs text-subtle">of booking widget clicks became a booking</span>
    </div>
  )
}
