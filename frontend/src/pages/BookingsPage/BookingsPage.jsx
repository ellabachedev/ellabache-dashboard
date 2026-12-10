import FilterBar from '../../components/FilterBar.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import { useFilters } from '../../hooks/useFilters.js'
import { ONE_YEAR_DAYS, toIsoDate } from '../../utils/dates.js'
import { DEFAULT_PRESET } from '../EcommercePage/ecommerceConfig.js'
import { useBookings, useBookingTrends } from '../EcommercePage/useEcommerce.js'
import BookingsSections from './BookingsSections.jsx'

// Online – Online bookings: treatment bookings made on the website (Google Analytics): Book now
// clicks, bookings, conversion per month, where people drop out and which channels they come from.
// Split from the Online store page (owner, 10 Dec 2026) so each page loads only its own reports.
export default function BookingsPage() {
  const { filters, setDateRange, clearChoices } = useFilters([], { defaultPreset: DEFAULT_PRESET })
  const bookings = useBookings(filters)
  const trends = useBookingTrends(filters)
  // Both use the same dates; take them from the first answer that has them.
  const first = [bookings, trends].find((q) => q.data?.period)?.data
  const period = first?.period

  return (
    <>
      <PageHeader
        section="Online"
        title="Online bookings"
        subtitle="Treatment bookings made on the website: clicks, bookings and where people drop out."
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
          <FilterBar
            filters={filters}
            fields={[]}
            onDateChange={setDateRange}
            onClear={clearChoices}
            maxDays={ONE_YEAR_DAYS}
          />
        </Reveal>
        <Reveal step={1}>
          <div className="space-y-10">
            <BookingsSections bookings={bookings} trends={trends} />
          </div>
        </Reveal>
      </div>
    </>
  )
}
