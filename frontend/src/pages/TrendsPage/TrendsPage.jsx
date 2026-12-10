import { BadgeCheck, UserCheck, UserPlus, Users } from 'lucide-react'
import { useSearchParams } from 'react-router'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import FilterBar from '../../components/FilterBar.jsx'
import KpiCard, { KpiGrid } from '../../components/KpiCard.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import { ErrorBlock, LoadingBlock } from '../../components/StateViews.jsx'
import { useFilterOptions } from '../../hooks/useSalesQueries.js'
import { useFilters } from '../../hooks/useFilters.js'
import { toIsoDate } from '../../utils/dates.js'
import { formatCount } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import MonthlyTable from './MonthlyTable.jsx'
import { TRENDS_HELP } from './metricHelp.js'
import TrendsChart from './TrendsChart.jsx'
import { CHANNELS, DEFAULT_CHANNEL, DEFAULT_PRESET, FILTER_FIELDS } from './trendsConfig.js'
import { useTrends } from './useTrends.js'

// Same names as the Salons YoY page (simplified 9 Dec 2026); "new to this channel" is explained in
// the hover help, not in the labels.
const CARDS = [
  { key: 'customers', tone: 'customers', label: 'Total customers', icon: Users },
  { key: 'new_customers', tone: 'customers', label: 'New customers', icon: UserPlus },
  // The more reliable new count (CLAUDE.md quirk 10), added 8 Dec 2026
  { key: 'new_with_contact', tone: 'customers', label: 'New customers (with email/phone)', icon: BadgeCheck },
  { key: 'returning_customers', tone: 'customers', label: 'Returning customers', icon: UserCheck },
]

// The chosen channel's months (last 13, for the chart and table) and totals (the chosen dates, for the
// score cards) from the API answer.
const channelOf = (data, channel) => data?.channels.find((c) => c.channel === channel)
const monthsFor = (data, channel) => channelOf(data, channel)?.months ?? []

// Customers – Trends: new and returning customers each month, compared with the same month last year.
export default function TrendsPage() {
  // Dates, salon and data source: the shared filter bar (kept in the page address, like every page)
  const { filters, setFilter, setDateRange, clearChoices } = useFilters(
    FILTER_FIELDS.map((f) => f.name),
    { defaultPreset: DEFAULT_PRESET },
  )
  const options = useFilterOptions()
  // The channel switch lives in the address too (?channel=salons), so a view can be shared.
  // Built from the live address: the filter bar updates it without telling the router.
  const [params, setParams] = useSearchParams()
  const channel = CHANNELS.some((c) => c.value === params.get('channel')) ? params.get('channel') : DEFAULT_CHANNEL
  const chooseChannel = (value) =>
    setParams(
      () => {
        const next = new URLSearchParams(window.location.search)
        next.set('channel', value)
        return next
      },
      { replace: true },
    )

  const query = useTrends(filters)
  const period = query.data?.period
  const months = monthsFor(query.data, channel)
  // Cards: the chosen dates as a whole, like every other page (since 10 Dec 2026)
  const totals = channelOf(query.data, channel)?.totals
  const channelLabel = CHANNELS.find((c) => c.value === channel).label

  return (
    <>
      <PageHeader
        section="Customers"
        title="Customer trends"
        meta={
          <PeriodSummary
            period={period}
            status={query.data?.status}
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
            extra={<SegmentedControl label="Channel" options={CHANNELS} value={channel} onChange={chooseChannel} />}
          />
          <StaleWarning status={query.data?.status} className="mt-2.5" />
        </Reveal>

        <Reveal step={1}>
          <section>
            <SectionTitle
              title={`Customers: ${channelLabel}`}
              // Plain words (owner, 9 Dec 2026); details such as "new to this channel" live in the hover help
              note="People who bought in these dates, compared with the same dates last year."
              tags={[SOURCE_TAG]}
            />
            {query.isPending && <LoadingBlock height="h-36" />}
            {query.isError && <ErrorBlock error={query.error} onRetry={query.refetch} />}
            {totals && (
              <KpiGrid className="grid-cols-2 xl:grid-cols-4">
                {CARDS.map((card, index) => (
                  <KpiCard
                    key={card.key}
                    delay={index * 140}
                    label={card.label}
                    help={TRENDS_HELP[card.key]}
                    kpi={totals[card.key]}
                    format={formatCount}
                    icon={card.icon}
                    tone={card.tone}
                  />
                ))}
              </KpiGrid>
            )}
          </section>
        </Reveal>

        <Reveal step={2}>
          <TrendsChart query={query} months={months} channelLabel={channelLabel} />
        </Reveal>

        <Reveal step={3}>
          <section>
            <SectionTitle
              title="Monthly table"
              // The month in progress is only in the table, so its rule is said here (once)
              note="The last 13 months, newest first. The month in progress is compared with the same days last year."
              tags={[SOURCE_TAG]}
            />
            <ChartCard
              title={channelLabel}
              query={query}
              isEmpty={(data) => monthsFor(data, channel).length === 0}
              emptyMessage="No months for this period."
              flush
            >
              {(data) => <MonthlyTable months={monthsFor(data, channel)} />}
            </ChartCard>
          </section>
        </Reveal>
      </div>
    </>
  )
}
