import { forScope } from '../utils/channelScope.js'
import { formatChange, formatMoney } from '../utils/format.js'
import HeroMetric from './HeroMetric.jsx'
import KpiCard, { KpiGrid } from './KpiCard.jsx'
import SectionTitle from './SectionTitle.jsx'
import { KpiSectionSkeleton } from './Skeleton.jsx'
import { ErrorBlock } from './StateViews.jsx'

// Hero block (headline revenue) on the left, a grid of six figures on the right.
// config: one entry of a page's KPI_SECTIONS; help: that section's plain explanations;
// scope: the channels left in by the "Data source" filter (note and tags may depend on it).
function KpiSection({ config, data, help = {}, scope }) {
  const aov = data.aov
  // Last year's revenue is already in the chip and the bars, so only AOV is added here.
  const extras = [
    {
      label: config.aovLabel,
      help: help.aov,
      value: formatMoney(aov.value),
      note: aov.change === null ? null : `${formatChange(aov.change)} vs last year`,
    },
  ]

  return (
    <section>
      <SectionTitle title={config.title} note={forScope(config.note, scope)} tags={forScope(config.tags, scope)} />
      {/* Hero beside the grid only on wide screens (the sidebar takes 240px); stacked below that. */}
      <div className="grid gap-4 xl:grid-cols-12">
        <HeroMetric
          className="xl:col-span-4"
          label={config.hero.label}
          help={help[config.hero.key]}
          kpi={data[config.hero.key]}
          format={formatMoney}
          variant={config.variant}
          extras={extras}
        />
        <KpiGrid className="grid-cols-2 md:grid-cols-3 xl:col-span-8">
          {config.cells.map((cell, index) => (
            <KpiCard
              key={cell.key}
              // Cards arrive one by one after the hero block (120 ms apart)
              delay={150 + index * 120}
              label={cell.label}
              help={help[cell.key]}
              kpi={data[cell.key]}
              format={cell.format}
              icon={cell.icon}
            />
          ))}
        </KpiGrid>
      </div>
    </section>
  )
}

// All KPI sections of a sales page. `sections` = the page's KPI_SECTIONS (each `id` is a key in the
// API response, e.g. 'total', 'products', 'treatments'); `help` = { [id]: { [key]: explanation } }.
export default function SalesKpiSections({ query, sections, help = {}, scope }) {
  // While loading: one skeleton per section, in the same layout (hero block + six cards).
  if (query.isPending) {
    return (
      <div className="space-y-14">
        {sections.map((config) => (
          <KpiSectionSkeleton key={config.id} />
        ))}
      </div>
    )
  }
  if (query.isError) return <ErrorBlock error={query.error} onRetry={query.refetch} />

  // While new numbers load, keep the old ones visible but dimmed (no flashing).
  const refreshing = query.isFetching
  return (
    <div className={`theme-fade space-y-14 ${refreshing ? 'opacity-50' : ''}`} aria-busy={refreshing}>
      {sections.map((config) => (
        <KpiSection key={config.id} config={config} data={query.data[config.id]} help={help[config.id]} scope={scope} />
      ))}
    </div>
  )
}
