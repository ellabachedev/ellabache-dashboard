import { lazy, Suspense, useState } from 'react'
import ChartCard from '../../../components/ChartCard.jsx'
import SegmentedControl from '../../../components/SegmentedControl.jsx'
import { ChartSkeleton, TableSkeleton } from '../../../components/Skeleton.jsx'
import { LoadingBlock } from '../../../components/StateViews.jsx'
import FunnelGroupsTable from './FunnelGroupsTable.jsx'
import { GROUP_OPTIONS, TREND_STEPS } from './funnelConfig.js'
import { FUNNEL_DEVICES } from '../ecommerceConfig.js'
import { useFunnel } from '../useEcommerce.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
const FunnelBarChart = lazy(() => import('./FunnelBarChart.jsx'))
const FunnelTrendChart = lazy(() => import('./FunnelTrendChart.jsx'))
const FunnelDeviceChart = lazy(() => import('./FunnelDeviceChart.jsx'))

const pick = (options) => options.map(({ value, label }) => ({ value, label }))
const groupOf = (d, key) => d.groups.find((g) => g.dimension === key)
const EMPTY = 'No store visits in these dates.'

// The funnel as columns, for all devices or one (its own switch and data). filters: page dates.
export function FunnelCard({ filters }) {
  const [device, setDevice] = useState('all')
  const query = useFunnel(filters, device)
  return (
    <ChartCard
      title="The funnel"
      subtitle="Visits that reached each step, and how many left there"
      actions={<SegmentedControl label="Device" options={FUNNEL_DEVICES} value={device} onChange={setDevice} />}
      skeleton={<ChartSkeleton height="h-80" />}
      query={query}
      isEmpty={(d) => !d.steps.length || !d.steps[0].sessions.value}
      emptyMessage={EMPTY}
    >
      {(d) => (
        <Suspense fallback={<LoadingBlock height="h-80" />}>
          <FunnelBarChart steps={d.steps} />
        </Suspense>
      )}
    </ChartCard>
  )
}

// Add to cart and buying rate per device. query: useFunnelDetails().
export function FunnelDeviceCard({ query }) {
  return (
    <ChartCard
      title="By device"
      subtitle="Share of visits that added to cart and bought"
      skeleton={<ChartSkeleton height="h-80" />}
      query={query}
      isEmpty={(d) => !groupOf(d, 'device')?.rows.length}
      emptyMessage={EMPTY}
    >
      {(d) => (
        <Suspense fallback={<LoadingBlock height="h-64" />}>
          <FunnelDeviceChart rows={groupOf(d, 'device').rows} />
        </Suspense>
      )}
    </ChartCard>
  )
}

// One step rate per month, with a step switch. query: useFunnelDetails(); country: 'australia' or 'all'.
export function FunnelTrendCard({ query, country }) {
  const [stepValue, setStepValue] = useState('cart')
  const step = TREND_STEPS.find((s) => s.value === stepValue)
  return (
    <ChartCard
      title="Each step, month by month"
      subtitle={`${step.label}, as a share ${step.of}`}
      actions={<SegmentedControl label="Step" options={pick(TREND_STEPS)} value={stepValue} onChange={setStepValue} />}
      skeleton={<ChartSkeleton />}
      query={query}
      isEmpty={(d) => d.months.length === 0}
      emptyMessage="No store visits in these months."
    >
      {(d) => (
        <Suspense fallback={<LoadingBlock height="h-56" />}>
          <FunnelTrendChart months={d.months} step={step} showBots={country === 'all'} />
        </Suspense>
      )}
    </ChartCard>
  )
}

// Conversion by segment (owner, 11 Dec 2026; was "Who buys, and who only looks"): the funnel per
// traffic source / landing page / device. query: useFunnelDetails().
export function FunnelGroupsCard({ query }) {
  const [groupValue, setGroupValue] = useState('source')
  return (
    <ChartCard
      title="Conversion by segment"
      subtitle="Each step as a share of that segment's own visits"
      actions={
        <SegmentedControl label="Split by" options={GROUP_OPTIONS} value={groupValue} onChange={setGroupValue} />
      }
      skeleton={<TableSkeleton rows={5} />}
      query={query}
      isEmpty={(d) => !groupOf(d, groupValue)?.rows.length}
      emptyMessage={EMPTY}
      flush
    >
      {(d) => <FunnelGroupsTable group={groupOf(d, groupValue)} />}
    </ChartCard>
  )
}
