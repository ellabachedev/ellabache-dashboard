import { lazy, Suspense } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import FilterBar from '../../components/FilterBar.jsx'
import KpiCard, { KpiGrid } from '../../components/KpiCard.jsx'
import NoteList from '../../components/NoteList.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { ErrorBlock, LoadingBlock } from '../../components/StateViews.jsx'
import { useFilters } from '../../hooks/useFilters.js'
import { toIsoDate } from '../../utils/dates.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import CommentsSection from './CommentsSection.jsx'
import { NPS_HELP } from './metricHelp.js'
import { CARDS, DEFAULT_PRESET } from './npsConfig.js'
import { useNpsOverview } from './useNps.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
const NpsMixChart = lazy(() => import('./NpsMixChart.jsx'))
const AnswersChart = lazy(() => import('./AnswersChart.jsx'))

// Customers – NPS over time: how likely customers are to recommend us (Stamped survey).
export default function NpsPage() {
  // Dates only: the survey has no salon or channel
  const { filters, setDateRange, clearChoices } = useFilters([], { defaultPreset: DEFAULT_PRESET })
  const query = useNpsOverview(filters)
  const period = query.data?.period
  const months = query.data?.months ?? []

  return (
    <>
      <PageHeader
        section="Customers"
        title="Net Promoter Score (NPS)"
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
          <FilterBar filters={filters} fields={[]} onDateChange={setDateRange} onClear={clearChoices} />
          <StaleWarning status={query.data?.status} className="mt-2.5" />
          <NoteList notes={query.data?.notes} className="mt-2.5" />
        </Reveal>

        <Reveal step={1}>
          <section>
            <SectionTitle
              title="NPS for these dates"
              note="All answers in the dates, compared with the same dates last year."
              tags={[SOURCE_TAG]}
            />
            {query.isPending && <LoadingBlock height="h-36" />}
            {query.isError && <ErrorBlock error={query.error} onRetry={query.refetch} />}
            {query.data && (
              <KpiGrid className="grid-cols-2 lg:grid-cols-5">
                {CARDS.map((card, index) => (
                  <KpiCard
                    key={card.key}
                    delay={index * 100}
                    label={card.label}
                    help={NPS_HELP[card.key]}
                    kpi={query.data.summary[card.key]}
                    format={card.format}
                    formatRate={card.formatRate}
                    lowerIsBetter={card.lowerIsBetter}
                    icon={card.icon}
                    tone={card.tone}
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
              note="The last 13 months up to the end date, whatever dates are chosen."
              tags={[SOURCE_TAG]}
            />
            <div className="grid gap-4 xl:grid-cols-5">
              <div className="xl:col-span-3">
                <ChartCard
                  title="NPS and answer mix per month"
                  subtitle="Share of promoters, passives and detractors, with the score (−100 to 100)"
                  query={query}
                  isEmpty={() => months.every((m) => m.nps === null)}
                  emptyMessage="No answers in these dates."
                >
                  {() => (
                    <Suspense fallback={<LoadingBlock height="h-64" />}>
                      <NpsMixChart months={months} />
                    </Suspense>
                  )}
                </ChartCard>
              </div>
              <div className="xl:col-span-2">
                <ChartCard
                  title="Answers per month"
                  subtitle="How many people answered, vs last year"
                  query={query}
                  isEmpty={() => months.every((m) => m.responses === 0)}
                  emptyMessage="No answers in these dates."
                >
                  {() => (
                    <Suspense fallback={<LoadingBlock height="h-64" />}>
                      <AnswersChart months={months} />
                    </Suspense>
                  )}
                </ChartCard>
              </div>
            </div>
          </section>
        </Reveal>

        <Reveal step={3}>
          <CommentsSection filters={filters} />
        </Reveal>
      </div>
    </>
  )
}
