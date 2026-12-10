import { lazy, Suspense } from 'react'
import BarList from '../../components/BarList.jsx'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import FilterBar from '../../components/FilterBar.jsx'
import KpiCard, { KpiGrid } from '../../components/KpiCard.jsx'
import NoteList from '../../components/NoteList.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { BarListSkeleton } from '../../components/Skeleton.jsx'
import { ErrorBlock, LoadingBlock } from '../../components/StateViews.jsx'
import { useFilterOptions } from '../../hooks/useSalesQueries.js'
import { useFilters } from '../../hooks/useFilters.js'
import { toIsoDate } from '../../utils/dates.js'
import { formatCount, formatMoney } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { ACTIVE_CARDS, ALL_CARDS, DEFAULT_PRESET, FILTER_FIELDS, GROUP_LABELS } from './lifetimeConfig.js'
import { LIFETIME_HELP } from './metricHelp.js'
import { useLifetimeActive, useLifetimeAll } from './useLifetime.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
const SpendBandsChart = lazy(() => import('./SpendBandsChart.jsx'))

// Customers – Lifetime value: how much a customer spends with us over time.
// Two views, each customer counted once: those who bought in the chosen dates (filters apply),
// and every customer who ever bought (all time, filters do not apply).
export default function LifetimePage() {
  const { filters, setFilter, setDateRange, clearChoices } = useFilters(
    FILTER_FIELDS.map((f) => f.name),
    { defaultPreset: DEFAULT_PRESET },
  )
  const options = useFilterOptions()
  const active = useLifetimeActive(filters)
  const all = useLifetimeAll()
  const period = active.data?.period
  const summary = all.data?.summary

  return (
    <>
      <PageHeader
        section="Customers"
        title="Customer lifetime value"
        subtitle="How much a customer spends with us over time."
        meta={
          <PeriodSummary
            period={period}
            status={active.data?.status}
            toDate={Boolean(period) && period.requested_end_date >= toIsoDate(new Date())}
          />
        }
      />

      <div className="space-y-10">
        <Reveal step={0}>
          <FilterBar
            filters={filters}
            fields={FILTER_FIELDS}
            options={options.data}
            onFilterChange={setFilter}
            onDateChange={setDateRange}
            onClear={clearChoices}
          />
          <StaleWarning status={active.data?.status} className="mt-2.5" />
        </Reveal>

        <Reveal step={1}>
          <section>
            <SectionTitle
              title="Customers who bought in these dates"
              note="Their spend and orders over their whole history, compared with the same dates last year."
              tags={[SOURCE_TAG]}
            />
            {active.isPending && <LoadingBlock height="h-36" />}
            {active.isError && <ErrorBlock error={active.error} onRetry={active.refetch} />}
            {active.data && (
              <>
                <KpiGrid className="grid-cols-2 lg:grid-cols-3">
                  {ACTIVE_CARDS.map((card, index) => (
                    <KpiCard
                      key={card.key}
                      delay={index * 100}
                      label={card.label}
                      help={LIFETIME_HELP[card.key]}
                      kpi={active.data.kpis[card.key]}
                      format={card.format}
                      icon={card.icon}
                      tone={card.tone}
                    />
                  ))}
                </KpiGrid>
                <NoteList notes={active.data.notes} className="mt-3" />
              </>
            )}
          </section>
        </Reveal>

        <Reveal step={2}>
          <section>
            <SectionTitle
              title="All customers"
              note={
                summary
                  ? `All ${formatCount(summary.customers)} people who have ever bought, all time. Not changed by the filters.`
                  : 'Everyone who has ever bought, all time. Not changed by the filters.'
              }
              tags={[SOURCE_TAG]}
            />
            {all.isPending && <LoadingBlock height="h-36" />}
            {all.isError && <ErrorBlock error={all.error} onRetry={all.refetch} />}
            {summary && (
              <KpiGrid className="grid-cols-2 lg:grid-cols-3">
                {ALL_CARDS.map((card, index) => (
                  <KpiCard
                    key={card.key}
                    delay={index * 100}
                    label={card.label}
                    help={LIFETIME_HELP[card.key]}
                    kpi={{ value: summary[card.key] }}
                    format={card.format}
                    icon={card.icon}
                    tone={card.tone}
                    caption="All time"
                  />
                ))}
              </KpiGrid>
            )}
          </section>
        </Reveal>

        <Reveal step={3}>
          <div className="grid gap-4 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <ChartCard
                title="Customers by total spend"
                subtitle="What each customer has spent in total, all time"
                query={all}
                isEmpty={(data) => data.bands.every((b) => b.customers === 0)}
                emptyMessage="No customers yet."
              >
                {(data) => (
                  <Suspense fallback={<LoadingBlock height="h-64" />}>
                    <SpendBandsChart bands={data.bands} />
                  </Suspense>
                )}
              </ChartCard>
            </div>
            <div className="lg:col-span-2">
              <ChartCard
                title="Where they buy"
                subtitle="Average customer value, all time"
                query={all}
                isEmpty={(data) => data.groups.every((g) => g.customers === 0)}
                emptyMessage="No customers yet."
                skeleton={<BarListSkeleton rows={3} />}
              >
                {(data) => <BuyerGroups data={data} />}
              </ChartCard>
            </div>
          </div>
        </Reveal>
      </div>
    </>
  )
}

// Salons only / Shopify only / both: average value per customer, and their share of customers.
function BuyerGroups({ data }) {
  const bars = data.groups.map((g) => ({
    label: `${GROUP_LABELS[g.group]} · ${formatCount(g.customers)}`,
    value: g.avg_value,
    share: g.customers / data.summary.customers,
  }))
  return (
    <div className="flex h-full flex-col">
      <BarList bars={bars} format={formatMoney} nameLabel="Customers" valueLabel="Avg value" shareLabel="Share" />
      {data.zero_spend_customers > 0 && (
        <p className="mt-auto pt-4 text-xs text-subtle">
          {formatCount(data.zero_spend_customers)} customers had orders but $0 spend (e.g. free items) and are in no group.
        </p>
      )}
    </div>
  )
}
