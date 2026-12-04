import { Globe, Store } from 'lucide-react'
import { formatCount, formatMoney, formatPercent } from '../utils/format.js'
import ChangeChip from './ChangeChip.jsx'
import ChartCard from './ChartCard.jsx'
import InfoLabel from './InfoLabel.jsx'
import { ChannelSplitSkeleton } from './Skeleton.jsx'

// The two channels, in the order shown. key = API field. Names: CLAUDE.md "Channel names".
const CHANNELS = [
  { key: 'salons', label: 'Salons', icon: Store },
  { key: 'online', label: 'Shopify', icon: Globe },
]

// One channel: label + sales + share on one line, a slim bar (share of the total), then the
// change vs last year and the orders.
function ChannelRow({ channel, data, total, help }) {
  const share = total > 0 ? data.revenue.value / total : 0
  const Icon = channel.icon
  return (
    <li>
      <div className="flex items-baseline justify-between gap-4">
        <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-heading">
          <span className="ios-icon ios-icon-sm" aria-hidden="true">
            <Icon size={11} strokeWidth={2.25} />
          </span>
          <InfoLabel label={channel.label} help={help} />
        </span>
        <span className="flex items-baseline gap-3 tabular-nums">
          <span className="text-sm font-semibold text-heading">{formatMoney(data.revenue.value)}</span>
          <span className="w-9 text-right text-xs text-subtle">{formatPercent(share, 0)}</span>
        </span>
      </div>
      {/* Bars start at zero: width = this channel's share of the total */}
      <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised">
        <div className="bar-grow bg-accent-gradient h-full rounded-full" style={{ width: `${share * 100}%` }} />
      </div>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <ChangeChip change={data.revenue.change} previousText={formatMoney(data.revenue.previous)} />
        <span className="text-xs text-subtle">{formatCount(data.orders.value)} orders</span>
      </div>
    </li>
  )
}

// Panel: one total (title + big number + change) above Salons and Shopify, each with its
// share and change vs last year. Built to sit two side by side.
// query: TanStack Query result of a channel-split endpoint ({ total, salons, online }).
// scope: channels left in by the "Data source" filter (only those rows are shown).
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
          {/* The total, then the channels that make it up */}
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <p className="font-display text-2xl font-extrabold tracking-[-0.025em] text-heading">
              {formatMoney(data.total.revenue.value)}
            </p>
            <span className="pb-1 text-xs text-subtle">{formatCount(data.total.orders.value)} orders</span>
          </div>
          <div className="mt-1">
            <ChangeChip change={data.total.revenue.change} previousText={formatMoney(data.total.revenue.previous)} />
          </div>
          <ul className="mt-4 space-y-4 border-t border-line pt-4">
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
      )}
    </ChartCard>
  )
}
