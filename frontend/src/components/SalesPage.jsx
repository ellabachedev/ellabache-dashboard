import { useFilters } from '../hooks/useFilters.js'
import { useFilterOptions, useSalesKpis } from '../hooks/useSalesQueries.js'
import { channelScope, forScope } from '../utils/channelScope.js'
import { toIsoDate } from '../utils/dates.js'
import { SOURCE_TAG } from '../utils/salesPageConfig.js'
import StaleWarning from './DataUpdated.jsx'
import FilterBar from './FilterBar.jsx'
import ItemsTableSection from './ItemsTableSection.jsx'
import NoteList from './NoteList.jsx'
import PageHeader from './PageHeader.jsx'
import PeriodSummary from './PeriodSummary.jsx'
import Reveal from './Reveal.jsx'
import RevenueBreakdowns from './RevenueBreakdowns.jsx'
import SalesKpiSections from './SalesKpiSections.jsx'

// A period that runs up to today is still filling in, so it is labelled "to date" (CLAUDE.md rule).
const isToDate = (period) => Boolean(period) && period.requested_end_date >= toIsoDate(new Date())

// The frame every sales page shares: header → filters → KPI sections → breakdowns → table.
// `config` holds what differs per page (see pages/*/pageConfig.js):
//   page ('products' | 'treatments'), title, subtitle, filterFields, kpiSections, help,
//   breakdowns: { title, note, totalLabel, list }, itemsLabels.
// `renderAfterKpis(filters, scope)` adds a page-only panel right under the KPI cards (e.g. the
// Salons vs Shopify split on Products); `renderExtra(filters, scope)` adds page-only sections at
// the end (e.g. gift cards on Products).
// subtitle and section notes / tags may be functions of `scope` (the channels the filter leaves in).
export default function SalesPage({ config, renderAfterKpis, renderExtra }) {
  const { filters, setFilter, setDateRange, clearChoices } = useFilters(
    config.filterFields.map((field) => field.name),
  )
  const scope = channelScope(filters.data_source)
  const options = useFilterOptions()
  const kpis = useSalesKpis(config.page, filters)
  const period = kpis.data?.period

  return (
    <>
      <PageHeader
        section="Customer sales"
        title={config.title}
        subtitle={forScope(config.subtitle, scope)}
        meta={<PeriodSummary period={period} status={kpis.data?.status} toDate={isToDate(period)} />}
      />

      {/* Each block fades up in turn on first load (60 ms apart); see theme/motion.css. */}
      <div className="space-y-14">
        <Reveal step={0}>
          <FilterBar
            filters={filters}
            fields={config.filterFields}
            options={options.data}
            onFilterChange={setFilter}
            onDateChange={setDateRange}
            onClear={clearChoices}
          />
          {/* Notes about the period (e.g. why it stops a day early) sit right under the dates */}
          <NoteList notes={kpis.data?.notes} className="mt-2.5 px-1" />
          <StaleWarning status={kpis.data?.status} className="mt-2.5" />
        </Reveal>
        <Reveal step={1}>
          <SalesKpiSections query={kpis} sections={config.kpiSections} help={config.help} scope={scope} />
          {renderAfterKpis && <div className="mt-4">{renderAfterKpis(filters, scope)}</div>}
        </Reveal>
        <Reveal step={2}>
          <RevenueBreakdowns
            page={config.page}
            filters={filters}
            breakdowns={config.breakdowns.list}
            title={config.breakdowns.title}
            tags={[SOURCE_TAG]}
            totalLabel={config.breakdowns.totalLabel}
          />
        </Reveal>
        <Reveal step={3}>
          <ItemsTableSection
            page={config.page}
            filters={filters}
            labels={config.itemsLabels}
            sectionTags={[SOURCE_TAG]}
          />
        </Reveal>
        {renderExtra && <Reveal step={4}>{renderExtra(filters, scope)}</Reveal>}
      </div>
    </>
  )
}
