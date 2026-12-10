import { useMemo } from 'react'
import BarList from '../../components/BarList.jsx'
import ChartCard from '../../components/ChartCard.jsx'
import InfoLabel from '../../components/InfoLabel.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { BarListSkeleton } from '../../components/Skeleton.jsx'
import { formatCount, formatPercent } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { INSIGHT_HELP } from './metricHelp.js'
import { useAddOnRate, useNewCustomerTreatments } from './useTreatmentsQueries.js'

// "(No category)" is not a real category: shown in grey.
const isBucket = (label) => label.startsWith('(')

// Headline line above a list: big number, then a quiet note (e.g. "Last year 12.5%").
function Headline({ value, note }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="font-display text-2xl font-extrabold tracking-[-0.025em] text-heading">{value}</span>
      {note && <span className="text-xs text-subtle">{note}</span>}
    </div>
  )
}

// Product add-on rate: overall, then per treatment category (highest rate first).
function AddOnPanel({ filters }) {
  const query = useAddOnRate(filters)
  const bars = useMemo(
    () =>
      (query.data?.categories ?? []).map((c) => ({
        label: c.label,
        value: c.rate,
        muted: isBucket(c.label),
      })),
    [query.data],
  )
  return (
    <ChartCard
      title={<InfoLabel label="Product add-on rate" help={INSIGHT_HELP.addOnRate} />}
      subtitle="Completed bookings where the customer also bought a product"
      skeleton={<BarListSkeleton rows={8} />}
      query={query}
      isEmpty={(data) => !data.visits.value}
      emptyMessage="No completed bookings for these filters."
    >
      {(data) => (
        <>
          <Headline
            value={formatPercent(data.rate.value)}
            note={[
              `${formatCount(data.visits_with_product.value)} of ${formatCount(data.visits.value)} bookings`,
              data.rate.previous !== null && `last year ${formatPercent(data.rate.previous)}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          />
          <BarList
            bars={bars}
            format={(v) => formatPercent(v)}
            nameLabel="Treatment category"
            valueLabel="Add-on rate"
          />
        </>
      )}
    </ChartCard>
  )
}

// First treatments of new customers (with email/phone): which treatments bring new customers in.
function NewCustomersPanel({ filters }) {
  const query = useNewCustomerTreatments(filters)
  const bars = useMemo(
    () =>
      (query.data?.rows ?? []).map((row) => ({
        label: row.item_name ?? '(No name)',
        value: row.customers,
        share: row.share,
      })),
    [query.data],
  )
  return (
    <ChartCard
      title={<InfoLabel label="First treatments of new customers" help={INSIGHT_HELP.newCustomers} />}
      subtitle="Top 10 · customers with email or phone"
      skeleton={<BarListSkeleton rows={8} />}
      query={query}
      isEmpty={(data) => data.rows.length === 0}
      emptyMessage="No new customers with a treatment for these filters."
    >
      {(data) => (
        <>
          <Headline value={formatCount(data.total_customers)} note="new customers had a treatment" />
          <BarList
            bars={bars}
            format={formatCount}
            nameLabel="First treatment"
            valueLabel="Customers"
            shareLabel="Share"
          />
        </>
      )}
    </ChartCard>
  )
}

// "Retail and new customers" (owner's choice, 4 Dec 2026): two marketing panels side by side,
// right after the Treatment sales cards.
export default function TreatmentInsights({ filters }) {
  return (
    <section>
      <SectionTitle
        title="Retail and new customers"
        note="Which treatments lead to product sales, and which bring in new customers."
        tags={[SOURCE_TAG]}
      />
      {/* Two panels side by side from large screens; stacked on smaller ones */}
      <div className="grid gap-4 lg:grid-cols-2">
        <AddOnPanel filters={filters} />
        <NewCustomersPanel filters={filters} />
      </div>
    </section>
  )
}
