import { BadgeCheck, UserCheck, UserPlus, Users } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { useSearchParams } from 'react-router'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import KpiCard, { KpiGrid } from '../../components/KpiCard.jsx'
import NoteList from '../../components/NoteList.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import { ErrorBlock, LoadingBlock } from '../../components/StateViews.jsx'
import { formatCount, formatMonth } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import MonthlyTable from './MonthlyTable.jsx'
import { TRENDS_HELP } from './metricHelp.js'
import { CHANNELS, DEFAULT_CHANNEL, DEFAULT_PERIOD, monthRange, PERIODS } from './trendsConfig.js'
import { useTrends } from './useTrends.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
const TrendChart = lazy(() => import('../../components/MonthlyTrendChart.jsx'))

const CARDS = [
  { key: 'customers', label: 'Total customers', icon: Users },
  { key: 'new_customers', label: 'New to this channel', icon: UserPlus },
  // The more reliable new count (CLAUDE.md quirk 10), added 8 Dec 2026
  { key: 'new_with_contact', label: 'New (with email/phone)', icon: BadgeCheck },
  { key: 'returning_customers', label: 'Returning to this channel', icon: UserCheck },
]

// The chosen channel's months from the API answer.
const monthsFor = (data, channel) => data?.channels.find((c) => c.channel === channel)?.months ?? []

// Customers – Trends: new and returning customers each month, compared with the same month last year.
export default function TrendsPage() {
  // Period and channel live in the page address (?period=24&channel=salons), so a view can be shared.
  const [params, setParams] = useSearchParams()
  const period = PERIODS.some((p) => p.value === params.get('period')) ? params.get('period') : DEFAULT_PERIOD
  const channel = CHANNELS.some((c) => c.value === params.get('channel')) ? params.get('channel') : DEFAULT_CHANNEL
  const choose = (name, value) => setParams((current) => ({ ...Object.fromEntries(current), [name]: value }), { replace: true })

  const { startMonth, endMonth } = monthRange(period)
  const query = useTrends(startMonth, endMonth)
  const months = monthsFor(query.data, channel)
  const latestFull = [...months].reverse().find((m) => !m.to_date)
  const channelLabel = CHANNELS.find((c) => c.value === channel).label

  return (
    <>
      <PageHeader
        section="Customers"
        title="Trends"
        subtitle="New and returning customers each month, compared with last year."
        meta={
          <PeriodSummary
            status={query.data?.status}
            toDate
            labels={{ current: `${formatMonth(startMonth)} – ${formatMonth(endMonth)}`, previous: 'last year' }}
          />
        }
      />

      <div className="space-y-10">
        <Reveal step={0}>
          <section aria-label="Filters" className="theme-fade glass glass-panel relative z-30 flex flex-wrap items-center gap-2 p-3">
            <SegmentedControl label="Period" options={PERIODS} value={period} onChange={(v) => choose('period', v)} />
            <SegmentedControl label="Channel" options={CHANNELS} value={channel} onChange={(v) => choose('channel', v)} />
          </section>
          <NoteList notes={query.data?.notes} className="mt-2.5 px-1" />
          <StaleWarning status={query.data?.status} className="mt-2.5" />
        </Reveal>

        <Reveal step={1}>
          <section>
            <SectionTitle
              title={latestFull ? `Latest full month: ${formatMonth(latestFull.month)}` : 'Latest full month'}
              // Said once (owner's rule, 4 Dec 2026): the channel shows in the switch above, "new" is
              // explained in the note and the hover help, the source in the tag
              note="Changes vs the same month last year. New = first purchase in the chosen channel."
              tags={[SOURCE_TAG]}
            />
            {query.isPending && <LoadingBlock height="h-36" />}
            {query.isError && <ErrorBlock error={query.error} onRetry={query.refetch} />}
            {latestFull && (
              <KpiGrid className="grid-cols-2 xl:grid-cols-4">
                {CARDS.map((card, index) => (
                  <KpiCard
                    key={card.key}
                    delay={index * 140}
                    label={card.label}
                    help={TRENDS_HELP[card.key]}
                    kpi={latestFull[card.key]}
                    format={formatCount}
                    icon={card.icon}
                  />
                ))}
              </KpiGrid>
            )}
          </section>
        </Reveal>

        <Reveal step={2}>
          <section>
            <SectionTitle
              title="Month by month"
              note="Full months only, this year against the same month last year. The month in progress is in the table below (vs the same days last year)."
              tags={[SOURCE_TAG]}
            />
            <div className="grid gap-4 xl:grid-cols-2">
              {[
                { measure: 'new_customers', title: 'New to this channel' },
                { measure: 'returning_customers', title: 'Returning to this channel' },
              ].map((chart) => (
                <div key={chart.measure} className="min-w-0">
                  <ChartCard title={`${chart.title} per month`} query={query} isEmpty={(data) => monthsFor(data, channel).length === 0}>
                    {(data) => (
                      <Suspense fallback={<LoadingBlock height="h-64" />}>
                        {/* Full months only: a month still in progress would look like a sudden crash */}
                        <TrendChart months={monthsFor(data, channel).filter((m) => !m.to_date)} measure={chart.measure} label={chart.title} />
                      </Suspense>
                    )}
                  </ChartCard>
                </div>
              ))}
            </div>
          </section>
        </Reveal>

        <Reveal step={3}>
          <section>
            <SectionTitle title="Monthly table" tags={[SOURCE_TAG]} />
            <ChartCard
              title={`${channelLabel}, newest month first`}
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
