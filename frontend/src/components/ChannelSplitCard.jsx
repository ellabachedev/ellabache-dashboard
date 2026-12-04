import { Globe, Store } from 'lucide-react'
import { formatCount, formatMoney, formatPercent } from '../utils/format.js'
import ChangeChip from './ChangeChip.jsx'
import ChartCard from './ChartCard.jsx'
import InfoLabel from './InfoLabel.jsx'

// The two channels, in the order shown. key = API field. Names: CLAUDE.md "Channel names".
const CHANNELS = [
  { key: 'salons', label: 'Salons', icon: Store },
  { key: 'online', label: 'Shopify (online)', icon: Globe },
]

// Headline: the total of both channels, with the change vs the same dates last year.
function Headline({ total, label, icon: Icon, help }) {
  return (
    <div>
      <p className="flex items-center gap-2 text-xs font-medium text-body">
        <span className="ios-icon ios-icon-sm" aria-hidden="true">
          <Icon size={11} strokeWidth={2.25} />
        </span>
        <InfoLabel label={label} help={help} />
      </p>
      <p className="font-display mt-2 text-3xl font-extrabold tracking-[-0.025em] text-heading">
        {formatMoney(total.revenue.value)}
      </p>
      <div className="mt-1.5">
        <ChangeChip change={total.revenue.change} previousText={formatMoney(total.revenue.previous)} />
      </div>
      <p className="mt-3 text-xs text-subtle">{formatCount(total.orders.value)} orders</p>
    </div>
  )
}

// One channel: label, sales, share of the total, change, and a slim bar (share of the total).
function ChannelRow({ channel, data, total, help }) {
  const share = total > 0 ? data.revenue.value / total : 0
  const Icon = channel.icon
  return (
    <li>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="flex items-center gap-2 text-sm font-medium text-heading">
          <span className="ios-icon ios-icon-sm" aria-hidden="true">
            <Icon size={11} strokeWidth={2.25} />
          </span>
          <InfoLabel label={channel.label} help={help} />
        </span>
        <span className="flex items-baseline gap-3 tabular-nums">
          <span className="text-sm font-semibold text-heading">{formatMoney(data.revenue.value)}</span>
          <span className="w-12 text-right text-xs text-subtle">{formatPercent(share, 0)}</span>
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

// Panel: a headline total beside Salons and Shopify (online), each with its share and change vs
// last year. query: TanStack Query result of a channel-split endpoint ({ period, total, salons,
// online }). scope: channels left in by the "Data source" filter (only those rows are shown).
// headline: { label, icon }; help: { total, salons, online } hover explanations.
export default function ChannelSplitCard({ query, scope, headline, help = {}, emptyMessage }) {
  const channels = CHANNELS.filter((channel) => scope[channel.key])
  const period = query.data?.period

  return (
    <ChartCard
      title={channels.length === 2 ? 'Salons vs Shopify' : channels[0].label}
      period={period ? { start: period.start_date, end: period.end_date } : undefined}
      query={query}
      isEmpty={(data) => !data.total.revenue.value && !data.total.revenue.previous}
      emptyMessage={emptyMessage}
    >
      {(data) => (
        // Headline on the left and the channels on the right on wide screens; stacked on phones.
        <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
          <Headline total={data.total} label={headline.label} icon={headline.icon} help={help.total} />
          <ul className="space-y-5">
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
