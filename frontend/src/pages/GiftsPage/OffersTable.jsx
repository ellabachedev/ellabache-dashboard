import { useState } from 'react'
import Button from '../../components/Button.jsx'
import ChartCard from '../../components/ChartCard.jsx'
import InfoLabel from '../../components/InfoLabel.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import { TableSkeleton } from '../../components/Skeleton.jsx'
import StatusToggle from '../../components/StatusToggle.jsx'
import { formatCount, formatMoney } from '../../utils/format.js'
import { GIFTS_HELP } from './metricHelp.js'
import { GivenCell, OfferCell, TypeBadge } from './OfferCells.jsx'
import { useGiftOffers } from './useGifts.js'

// Which offers to list (the API picks and orders them). "In these dates" = given in the chosen
// dates, or active now.
const VIEWS = [
  { value: 'dates', label: 'In these dates' },
  { value: 'live', label: 'Active' },
  { value: 'all', label: 'All offers' },
]
// The table's own gift type filter ('' = the page's Gift type filter, or every type)
const TYPES = [
  { value: '', label: 'All types' },
  { value: 'Bonus Mini', label: 'Bonus Mini' },
  { value: 'GWP', label: 'GWP' },
]

const HEAD = 'px-3 py-2.5 font-semibold'
const NUM = 'px-3 py-2.5 text-right tabular-nums'

// One row per BOGOS gift offer (API `offers`): on/off and name from BOGOS, numbers from the orders.
// Switched-on offers first, then by orders; gifts that fit no single offer last, in grey.
// Shows 10 offers; "Load more" fetches the next 10 from the API. period: the page's dates.
export default function OffersTable({ filters, period }) {
  const [view, setView] = useState('dates')
  const [type, setType] = useState('')
  // A type picked here replaces the page's Gift type filter for this table only
  const query = useGiftOffers(type ? { ...filters, gift_type: [type] } : filters, view)
  const first = query.data?.pages[0]
  // Each view's number of offers as a small badge, once the first page has arrived
  const views = VIEWS.map((v) => ({ ...v, count: first?.counts[v.value] }))
  return (
    <ChartCard
      title={<InfoLabel label="Gift offers" help={GIFTS_HELP.offers} />}
      subtitle="From BOGOS · numbers from the Shopify orders"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl label="Gift type" options={TYPES} value={type} onChange={setType} />
          <SegmentedControl label="Offers to show" options={views} value={view} onChange={setView} />
        </div>
      }
      skeleton={<TableSkeleton rows={6} />}
      query={query}
      isEmpty={(data) => !data.pages[0].available}
      emptyMessage="BOGOS could not be reached, so the offers are not shown. Try again in a few minutes."
      flush
    >
      {(data) => {
        const { start_date: start, end_date: end } = period ?? {}
        // Every page loaded so far, in order
        const rows = data.pages.flatMap((page) => page.offers)
        const total = data.pages[0].total
        if (rows.length === 0) {
          return (
            <p className="px-5 py-10 text-center text-sm text-subtle">
              {view === 'live' ? 'No gift offer is active in BOGOS right now.' : 'No gift offers in these dates.'}
            </p>
          )
        }
        return (
          <div className="table-surface overflow-x-auto">
            {/* e.g. "offers are from the last successful check" when BOGOS is down for a moment */}
            {data.pages[0].notes.map((note) => (
              <p key={note} className="px-5 pt-3 text-xs text-warning-ink">
                {note}
              </p>
            ))}
            <table className="w-full min-w-[860px] text-[0.8125rem]">
              <thead>
                <tr className="border-y border-line bg-raised/70 text-left text-[0.6875rem] tracking-wider text-subtle uppercase">
                  <th scope="col" className="w-16 py-2.5 pr-2 pl-5 font-semibold">
                    Active
                  </th>
                  <th scope="col" className={HEAD}>
                    Offer
                  </th>
                  <th scope="col" className={HEAD}>
                    Gift type
                  </th>
                  <th scope="col" className={HEAD}>
                    Given
                  </th>
                  {['Orders', 'Units', 'Sales', 'AOV'].map((label) => (
                    <th key={label} scope="col" className={`${HEAD} text-right last:pr-5`}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((offer) => {
                  const muted = offer.id === null
                  return (
                    <tr key={offer.id ?? 'not-matched'} className={muted ? 'text-subtle' : ''}>
                      <td className="py-3 pr-2 pl-5">
                        {muted ? (
                          <span aria-hidden="true">—</span>
                        ) : (
                          <StatusToggle on={offer.live} label={offer.name} />
                        )}
                      </td>
                      <td className="max-w-96 px-3 py-3">
                        <OfferCell offer={offer} muted={muted} />
                      </td>
                      <td className="px-3 py-3">
                        <TypeBadge type={offer.gift_type} />
                      </td>
                      <td className="w-52 px-3 py-3">{start && <GivenCell offer={offer} start={start} end={end} />}</td>
                      <td className={NUM}>{formatCount(offer.orders)}</td>
                      <td className={NUM}>{formatCount(offer.units)}</td>
                      <td className={NUM}>{offer.orders ? formatMoney(offer.sales) : '—'}</td>
                      <td className={`${NUM} pr-5`}>{offer.orders ? formatMoney(offer.aov) : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {/* "1–10 of 35" and Load more (asks the API for the next 10) */}
            <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-xs text-subtle">
              <span>
                <span className="font-semibold text-heading tabular-nums">1–{rows.length}</span> of {total} offers
              </span>
              {query.hasNextPage && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => query.fetchNextPage()}
                  disabled={query.isFetchingNextPage}
                >
                  {query.isFetchingNextPage ? 'Loading…' : `Load ${Math.min(10, total - rows.length)} more`}
                </Button>
              )}
            </div>
          </div>
        )
      }}
    </ChartCard>
  )
}
