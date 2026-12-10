import { useFilters } from '../hooks/useFilters.js'
import { useFilterOptions, useSalesKpis } from '../hooks/useSalesQueries.js'
import { channelScope } from '../utils/channelScope.js'
import { toIsoDate } from '../utils/dates.js'
import StaleWarning from './DataUpdated.jsx'
import FilterBar from './FilterBar.jsx'
import ItemsTableSection from './ItemsTableSection.jsx'
import NoteList from './NoteList.jsx'
import PageHeader from './PageHeader.jsx'
import PeriodSummary from './PeriodSummary.jsx'
import Reveal from './Reveal.jsx'
import RevenueBreakdowns from './RevenueBreakdowns.jsx'
import SalesKpiSections from './SalesKpiSections.jsx'
import SalesMonthlyTrend from './SalesMonthlyTrend.jsx'

// A period that runs up to today is still filling in, so it is labelled "to date" (CLAUDE.md rule).
const isToDate = (period) => Boolean(period) && period.requested_end_date >= toIsoDate(new Date())

// The frame every sales page shares (owner's choice, 4 Dec 2026: one clear flow, facts said once):
//   header (title, period) → filters → KPI sections → month by month → page-only section →
//   breakdowns → table.
// The period is shown once (under the title), not on every panel; chart sections carry a
// "BigQuery" source tag (owner's choice, 4 Dec 2026).
// `config` holds what differs per page (see pages/*/pageConfig.js):
//   page ('products' | 'treatments'), title, monthlyLabel, filterFields, kpiSections, help,
//   breakdowns: { title, totalLabel, list }, itemsLabels.
// `renderAfterKpis(filters, scope)` adds a page-only section after the KPI cards (e.g. "Sales by
// channel" on Products). subtitle and section notes / tags may be functions of `scope` (the
// channels the "Data source" filter leaves in).
export default function SalesPage({ config, renderAfterKpis }) {
  const { filters, setFilter, setDateRange, clearChoices } = useFilters(config.filterFields.map((field) => field.name))
  const scope = channelScope(filters.data_source)
  const options = useFilterOptions()
  const kpis = useSalesKpis(config.page, filters)
  const period = kpis.data?.period

  // Blocks in page order; each fades up in turn on first load (60 ms apart, theme/motion.css).
  const blocks = [
    <SalesKpiSections
      key="kpis"
      query={kpis}
      sections={config.kpiSections}
      help={config.help}
      scope={scope}
      filters={filters}
    />,
    <SalesMonthlyTrend key="monthly" page={config.page} filters={filters} label={config.monthlyLabel} />,
    renderAfterKpis && <div key="extra">{renderAfterKpis(filters, scope)}</div>,
    <RevenueBreakdowns
      key="breakdowns"
      page={config.page}
      filters={filters}
      breakdowns={config.breakdowns.list}
      title={config.breakdowns.title}
      totalLabel={config.breakdowns.totalLabel}
    />,
    <ItemsTableSection key="table" page={config.page} filters={filters} labels={config.itemsLabels} />,
  ].filter(Boolean)

  return (
    <>
      <PageHeader
        section="Sales"
        title={config.title}
        meta={<PeriodSummary period={period} status={kpis.data?.status} toDate={isToDate(period)} />}
      />

      <div className="space-y-10">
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
        {blocks.map((block, index) => (
          <Reveal key={block.key} step={index + 1}>
            {block}
          </Reveal>
        ))}
      </div>
    </>
  )
}
