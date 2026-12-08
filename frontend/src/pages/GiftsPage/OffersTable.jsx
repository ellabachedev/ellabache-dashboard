import ChangeChip from '../../components/ChangeChip.jsx'
import ChartCard from '../../components/ChartCard.jsx'
import InfoLabel from '../../components/InfoLabel.jsx'
import { TableSkeleton } from '../../components/Skeleton.jsx'
import { formatCount, formatDateRange, formatMoney } from '../../utils/format.js'
import { GIFTS_HELP } from './metricHelp.js'
import ProductThumb from './ProductThumb.jsx'

// Offers given to fewer orders than this are one-off / manual gifts: shown in grey at the end.
const SMALL_OFFER_ORDERS = 10

const dayNumber = (iso) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000

// Where the offer ran inside the chosen dates, as a slim bar (left = start, width = length).
function TimelineBar({ offer, start, end }) {
  const total = dayNumber(end) - dayNumber(start) + 1
  const left = ((dayNumber(offer.start) - dayNumber(start)) / total) * 100
  const width = ((dayNumber(offer.end) - dayNumber(offer.start) + 1) / total) * 100
  return (
    <div className="relative h-1.5 w-full min-w-28 overflow-hidden rounded-full bg-raised" aria-hidden="true">
      <span
        className={`absolute inset-y-0 rounded-full ${offer.small ? 'bg-chart-muted' : 'bg-accent-gradient'}`}
        style={{ left: `${Math.max(left, 0)}%`, width: `${Math.max(width, 1.5)}%` }}
      />
    </div>
  )
}

// Gift type as a small capsule: Bonus Mini (blue) / GWP (purple) / Unclassified (grey).
function TypeBadge({ type }) {
  const tone =
    type === 'GWP'
      ? 'bg-[color-mix(in_srgb,var(--eb-chart-4)_14%,transparent)] text-[var(--eb-chart-4)]'
      : type === 'Bonus Mini'
        ? 'bg-accent-subtle text-accent-ink'
        : 'bg-raised text-subtle'
  return <span className={`rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold whitespace-nowrap ${tone}`}>{type}</span>
}

// One row per offer worked out from the orders, newest first; small one-off gifts at the end.
export default function OffersTable({ query }) {
  return (
    <ChartCard
      title={<InfoLabel label="Offers" help={GIFTS_HELP.offers} />}
      subtitle="Worked out from the orders, newest first · AOV vs orders without a gift on the same days"
      skeleton={<TableSkeleton rows={6} />}
      query={query}
      isEmpty={(data) => data.offers.length === 0}
      emptyMessage="No gifts were given in these dates."
      flush
    >
      {(data) => {
        const { start_date: start, end_date: end } = data.period
        const offers = data.offers.map((o) => ({ ...o, small: o.orders < SMALL_OFFER_ORDERS }))
        const rows = [...offers.filter((o) => !o.small), ...offers.filter((o) => o.small)]
        return (
          <div className="table-surface overflow-x-auto">
            <table className="w-full min-w-[760px] text-[0.8125rem]">
              <thead>
                <tr className="border-y border-line bg-raised/70 text-left text-[0.6875rem] font-semibold tracking-wider text-subtle uppercase">
                  <th scope="col" className="px-5 py-2.5 font-semibold">Offer</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">When</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">Orders</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">Units</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">Sales</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">AOV</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-semibold">vs no gift</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((offer) => (
                  <tr key={`${offer.name}-${offer.start}`} className={offer.small ? 'text-subtle' : ''}>
                    <td className="max-w-96 px-5 py-2.5">
                      <div className="flex items-center gap-3">
                        {/* The gifts' photos, slightly overlapping (at most 3) */}
                        <div className="flex shrink-0 -space-x-2">
                          {offer.skus.slice(0, 3).map((sku, i) => (
                            <ProductThumb key={sku} url={offer.images[i]} title={offer.titles[i]} size={32} />
                          ))}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <TypeBadge type={offer.gift_type} />
                            <span className={`tabular-nums ${offer.small ? '' : 'font-semibold text-heading'}`}>
                              {offer.skus.join(' + ')}
                            </span>
                          </div>
                          {/* The gift names, so nobody needs to remember SKUs */}
                          <p className="mt-0.5 truncate text-xs text-subtle" title={offer.titles.join(', ')}>
                            {offer.titles.join(', ')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="w-56 px-3 py-2.5">
                      <p className="mb-1 text-xs whitespace-nowrap">{formatDateRange(offer.start, offer.end)}</p>
                      <TimelineBar offer={offer} start={start} end={end} />
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatCount(offer.orders)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatCount(offer.units)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatMoney(offer.sales)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatMoney(offer.aov)}</td>
                    <td className="px-5 py-2.5 text-right">
                      <ChangeChip change={offer.aov_uplift} compact />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }}
    </ChartCard>
  )
}
