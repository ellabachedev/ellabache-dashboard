import { Globe, Store } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { formatCount, formatMoney, formatPercent } from '../utils/format.js'
import ChangeChip from './ChangeChip.jsx'
import ChartCard from './ChartCard.jsx'
import InfoLabel from './InfoLabel.jsx'
import { ChannelSplitSkeleton } from './Skeleton.jsx'

// lazy: the chart library downloads separately, only when a chart is shown.
const SalesChannelDonut = lazy(() => import('./SalesChannelDonut.jsx'))

// The two channels, in the order shown. key = API field; slot = palette colour (same in the donut
// and the dot beside each row). Names: CLAUDE.md "Channel names".
const CHANNELS = [
  { key: 'salons', label: 'Salons', icon: Store, slot: 0 },
  { key: 'online', label: 'Shopify', icon: Globe, slot: 1 },
]

// One channel: colour dot + label, sales + share, then the change vs last year and the orders.
function ChannelRow({ channel, data, total, help }) {
  const share = total > 0 ? data.revenue.value / total : 0
  const Icon = channel.icon
  return (
    <li>
      <div className="flex items-baseline justify-between gap-4">
        <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-heading">
          {/* Same colour as this channel's slice of the donut */}
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ background: `var(--eb-chart-${channel.slot + 1})` }}
          />
          <Icon size={13} strokeWidth={2} className="shrink-0 text-subtle" aria-hidden="true" />
          <InfoLabel label={channel.label} help={help} />
        </span>
        <span className="flex items-baseline gap-3 tabular-nums">
          <span className="text-sm font-semibold text-heading">{formatMoney(data.revenue.value)}</span>
          <span className="w-9 text-right text-xs text-subtle">{formatPercent(share, 0)}</span>
        </span>
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pl-[18px]">
        <ChangeChip change={data.revenue.change} previousText={formatMoney(data.revenue.previous)} />
        <span className="text-xs text-subtle">{formatCount(data.orders.value)} orders</span>
      </div>
    </li>
  )
}

// Panel: the total (big number + change), then a donut of Salons vs Shopify (total in the hole)
// beside one row per channel with its sales, share and change vs last year. With one channel left
// by the "Data source" filter, the donut is skipped (one slice says nothing).
// query: TanStack Query result of a channel-split endpoint ({ total, salons, online }).
// title: the measure ("Product sales"); help: { total, salons, online } hover explanations.
export default function ChannelSplitCard({ query, scope, title, help = {}, emptyMessage }) {
  const channels = CHANNELS.filter((channel) => scope[channel.key])

  return (
    <ChartCard
      title={<InfoLabel label={title} help={help.total} />}
      skeleton={<ChannelSplitSkeleton />}
      query={query}
      isEmpty={(data) => !data.total.revenue.value && !data.total.revenue.previous}
      emptyMessage={emptyMessage}
    >
      {(data) => (
        <div>
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <p className="font-display text-2xl font-extrabold tracking-[-0.025em] text-heading">
              {formatMoney(data.total.revenue.value)}
            </p>
            <span className="pb-1 text-xs text-subtle">{formatCount(data.total.orders.value)} orders</span>
          </div>
          <div className="mt-1">
            <ChangeChip change={data.total.revenue.change} previousText={formatMoney(data.total.revenue.previous)} />
          </div>
          <div className="mt-4 flex flex-col items-center gap-5 border-t border-line pt-4 sm:flex-row">
            {channels.length > 1 && (
              <Suspense fallback={<div className="h-40 w-40 shrink-0" />}>
                <SalesChannelDonut
                  total={data.total.revenue.value}
                  slices={channels.map((c) => ({
                    key: c.key,
                    label: c.label,
                    value: data[c.key].revenue.value,
                    slot: c.slot,
                  }))}
                />
              </Suspense>
            )}
            <ul className="w-full min-w-0 flex-1 space-y-4">
              {channels.map((channel) => (
                <ChannelRow
                  key={channel.key}
                  channel={channel}
                  data={data[channel.key]}
                  total={data.total.revenue.value}
                  help={help[channel.key]}
                />
              ))}
            </ul>
          </div>
        </div>
      )}
    </ChartCard>
  )
}
