import { lazy, Suspense, useState } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import FilterBar from '../../components/FilterBar.jsx'
import KpiCard, { KpiGrid } from '../../components/KpiCard.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import { KpiSectionSkeleton } from '../../components/Skeleton.jsx'
import { ErrorBlock, LoadingBlock } from '../../components/StateViews.jsx'
import { useFilters } from '../../hooks/useFilters.js'
import { useFilterOptions } from '../../hooks/useSalesQueries.js'
import { toIsoDate } from '../../utils/dates.js'
import { formatCount, formatMonth } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { SALONS_HELP } from './metricHelp.js'
import { CARDS, CHART_MEASURES, FILTER_FIELDS, SALON_GROUPS } from './salonsConfig.js'
import SalonsTable, { NO_SALON } from './SalonsTable.jsx'
import { useSalonsMonthly, useSalonsSummary } from './useSalonsQueries.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
const MonthlyTrendChart = lazy(() => import('../../components/MonthlyTrendChart.jsx'))

// A period that runs up to today is still filling in, so it is labelled "to date" (CLAUDE.md rule).
const isToDate = (period) => Boolean(period) && period.requested_end_date >= toIsoDate(new Date())

// Score cards for all chosen salons together (each person counted once).
// filtered: a State / Salon / Active salon filter is on, so the title says "Chosen salons".
function SalonKpis({ query, filtered }) {
  if (query.isPending) return <KpiSectionSkeleton />
  if (query.isError) return <ErrorBlock error={query.error} onRetry={query.refetch} />
  return (
    <section>
      <SectionTitle
        title={filtered ? 'Chosen salons' : 'All salons'}
        note="Customers who visited a salon in this period, compared with the same dates last year."
        tags={[SOURCE_TAG]}
      />
      <KpiGrid className="grid-cols-2 xl:grid-cols-4">
        {CARDS.map((card, index) => (
          <KpiCard
            key={card.key}
            delay={index * 120}
            label={card.label}
            help={SALONS_HELP[card.key]}
            kpi={query.data.total[card.key]}
            format={formatCount}
            icon={card.icon}
          />
        ))}
      </KpiGrid>
    </section>
  )
}

// The months of the chosen dates, this year against the same month last year, like the old
// Looker page's three charts: one chart with a switch for the salon group (All / Active / Inactive)
// and one for the measure (Total / New / Returning).
function SalonsTrend({ filters }) {
  const [measure, setMeasure] = useState('customers')
  const [group, setGroup] = useState('all')
  const query = useSalonsMonthly(filters)
  const { title } = CHART_MEASURES.find((m) => m.value === measure)
  const groupLabel = SALON_GROUPS.find((g) => g.value === group).title
  // Subtitle: the first and last full month shown
  const full = query.data?.months.filter((m) => !m.to_date) ?? []
  const range = full.length ? `${formatMonth(full[0].month)} – ${formatMonth(full[full.length - 1].month)}` : ''

  return (
    <section>
      <SectionTitle
        title="Month by month"
        note="Full months, each against the same month last year. A month in progress is left out (a few days would look like a drop); pick it in the table below."
        tags={[SOURCE_TAG]}
      />
      <ChartCard
        title={`${title} per month, ${groupLabel}`}
        subtitle={range}
        query={query}
        isEmpty={(data) => data.months.every((m) => m.to_date || !m.all.customers.value)}
        emptyMessage="No full month in these dates. Pick a longer period, or see the table below."
        actions={
          <div className="flex flex-wrap gap-2">
            <SegmentedControl label="Salons" options={SALON_GROUPS} value={group} onChange={setGroup} />
            <SegmentedControl label="Measure" options={CHART_MEASURES} value={measure} onChange={setMeasure} />
          </div>
        }
      >
        {(data) => (
          <Suspense fallback={<LoadingBlock height="h-64" />}>
            {/* Full months only; the chart reads one group: { month, customers, new_customers, … } */}
            <MonthlyTrendChart
              months={data.months
                .filter((m) => !m.to_date)
                .map((m) => ({ month: m.month, to_date: false, ...m[group] }))}
              measure={measure}
              label={title}
            />
          </Suspense>
        )}
      </ChartCard>
    </section>
  )
}

// Salons Year on Year (owner's choice, 4 Dec 2026): customers, new and returning for all salons and
// for each salon, against the same dates last year. Rules match the old Looker page's source
// (retool_reporting.salons_data_yoy), but any date range works and partial months are compared fairly.
export default function SalonsPage() {
  // Opens on 1 January to today (owner's choice, 4 Dec 2026), like the old Looker page.
  const { filters, setFilter, setDateRange, clearChoices } = useFilters(
    FILTER_FIELDS.map((f) => f.name),
    { defaultPreset: 'ytd' },
  )
  const options = useFilterOptions()
  const summary = useSalonsSummary(filters)
  const period = summary.data?.period

  return (
    <>
      <PageHeader
        section="Customer sales"
        title="Salons year on year"
        subtitle="Customers per salon, compared with the same dates last year."
        meta={<PeriodSummary period={period} status={summary.data?.status} toDate={isToDate(period)} />}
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
          <StaleWarning status={summary.data?.status} className="mt-2.5" />
        </Reveal>
        <Reveal step={1}>
          <SalonKpis query={summary} filtered={FILTER_FIELDS.some((f) => filters[f.name]?.length)} />
        </Reveal>
        <Reveal step={2}>
          <SalonsTrend filters={filters} />
        </Reveal>
        <Reveal step={3}>
          <section>
            <SectionTitle
              title="Salon performance"
              // The count leaves out "No salon recorded" (not a salon).
              note={`${
                summary.data
                  ? `${formatCount(summary.data.salons.filter((s) => s.salon !== NO_SALON).length)} salons. `
                  : ''
              }Pick a month to see that month on its own (like the old Looker columns); "Whole period" counts each customer once.`}
              tags={[SOURCE_TAG]}
            />
            <SalonsTable filters={filters} />
          </section>
        </Reveal>
      </div>
    </>
  )
}
