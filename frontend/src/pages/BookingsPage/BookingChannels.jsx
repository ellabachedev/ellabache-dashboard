import { lazy, Suspense } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import { LoadingBlock } from '../../components/StateViews.jsx'
import { isUnknownChannel } from '../EcommercePage/ecommerceConfig.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
const ChannelDonut = lazy(() => import('./ChannelDonut.jsx'))

// Top channels shown as their own slice; the rest are added up as "Others" so the donut stays readable.
const TOP = 5

// Book now clicks and bookings by channel (Google Analytics), as two donuts side by side,
// like Looker's "Online Treatment Bookings Events / Booking Success by Channel".
export default function BookingChannels({ query }) {
  const isEmpty = (data) => data.channels.length === 0
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <ChartCard
        title="Book now clicks by channel"
        subtitle="All Book now clicks (booking widget + website buttons), by where people came from"
        query={query}
        isEmpty={isEmpty}
        emptyMessage="No Book now clicks in these dates."
      >
        {(data) => (
          <Suspense fallback={<LoadingBlock height="h-48" />}>
            <ChannelDonut
              {...donutData(data.channels, 'clicks', 'click_share')}
              totalLabel="clicks"
              ariaLabel="Book now clicks by channel"
            />
          </Suspense>
        )}
      </ChartCard>
      <ChartCard
        title="Bookings by channel"
        subtitle="Where the people who booked came from"
        query={query}
        isEmpty={isEmpty}
        emptyMessage="No bookings in these dates."
      >
        {(data) => (
          <Suspense fallback={<LoadingBlock height="h-48" />}>
            <ChannelDonut
              {...donutData(data.channels, 'bookings', 'booking_share')}
              totalLabel="bookings"
              ariaLabel="Bookings by channel"
            />
          </Suspense>
        )}
      </ChartCard>
    </div>
  )
}

// Slices for one measure: the top channels, then "Others" (the rest added up). Values and shares come
// from the API; only the small channels are combined here for display.
function donutData(channels, value, share) {
  // Colour number per channel from the clicks ranking, so a channel looks the same in both donuts
  const known = channels.filter((ch) => !isUnknownChannel(ch.channel)).sort((a, b) => b.clicks - a.clicks)
  const slot = new Map(known.map((ch, i) => [ch.channel, i]))
  const sorted = channels.filter((ch) => ch[value] > 0).sort((a, b) => b[value] - a[value])
  const slices = sorted.slice(0, TOP).map((ch) => ({
    label: ch.channel,
    value: ch[value],
    share: ch[share],
    slot: slot.get(ch.channel) ?? 0,
    grey: isUnknownChannel(ch.channel) ? 'unknown' : null,
  }))
  const rest = sorted.slice(TOP)
  if (rest.length > 0) {
    slices.push({
      label: `Others (${rest.length})`,
      value: rest.reduce((sum, ch) => sum + ch[value], 0),
      share: rest.reduce((sum, ch) => sum + ch[share], 0),
      grey: 'others',
    })
  }
  const total = sorted.reduce((sum, ch) => sum + ch[value], 0)
  return { slices, total }
}
