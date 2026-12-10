import { PieChart } from 'lucide-react'
import { forScope } from '../utils/channelScope.js'
import { formatChange, formatMoney, formatPercent } from '../utils/format.js'
import HeroMetric from './HeroMetric.jsx'
import InfoLabel from './InfoLabel.jsx'
import KpiCard, { KpiGrid } from './KpiCard.jsx'
import SectionTitle from './SectionTitle.jsx'
import { KpiSectionSkeleton } from './Skeleton.jsx'
import { ErrorBlock } from './StateViews.jsx'

// Highlight capsule beside the section title (owner's choice, 4 Dec 2026):
//   [pie]  66%  of total sales are from treatments  |  last year 65%
// The share comes from the API (share_of_total). iOS glass capsule, the same material as the
// date line under the page title (.glass-capsule) with a glass icon tile like the score cards;
// the percentage in bold brand navy is what makes it stand out.
function ShareHighlight({ label, share, help }) {
  if (share?.value === null || share?.value === undefined) return null
  const hasPrevious = share.previous !== null && share.previous !== undefined
  return (
    <div
      // Phones: may wrap to two lines, so a rounded box; from sm up: one line, a full capsule.
      // Compact, same height as the date line under the page title (owner's choice: minimal)
      className="glass glass-capsule inline-flex max-w-full flex-wrap items-center gap-x-2.5 gap-y-0.5 rounded-2xl py-1 pr-3.5 pl-1 text-[0.8125rem] sm:flex-nowrap sm:rounded-full"
      aria-label={`${formatPercent(share.value, 0)} of total sales are from ${label.toLowerCase()}`}
    >
      <span className="ios-icon ios-icon-sm" aria-hidden="true">
        <PieChart size={11} strokeWidth={2.25} />
      </span>
      <span className="flex min-w-0 items-baseline gap-1 sm:whitespace-nowrap">
        <span className="font-display font-bold text-accent tabular-nums">{formatPercent(share.value, 0)}</span>
        {/* Full sentence so it says what the % is: "66% of total sales are from treatments" */}
        <span className="text-heading">
          of <InfoLabel label="total sales" help={help} /> are from {label.toLowerCase()}
        </span>
      </span>
      {hasPrevious && (
        <>
          {/* Divider only on one line (sm up); on phones "last year" sits on its own line */}
          <span aria-hidden="true" className="hidden h-3.5 w-px bg-line sm:block" />
          <span className="pl-7 text-xs whitespace-nowrap text-subtle sm:pl-0">
            last year {formatPercent(share.previous, 0)}
          </span>
        </>
      )}
    </div>
  )
}

// Hero block (headline revenue) on the left, a grid of six figures on the right.
// config: one entry of a page's KPI_SECTIONS; help: that section's plain explanations;
// scope: the channels left in by the "Data source" filter (note and tags may depend on it);
// share: the API's share_of_total, shown when config.shareOfTotal is set.
function KpiSection({ config, data, help = {}, scope, share }) {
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
      {/* The share highlight sits on the right of the title (below it on narrow screens) */}
      <SectionTitle title={config.title} note={forScope(config.note, scope)} tags={forScope(config.tags, scope)}>
        {share && <ShareHighlight label={config.shareOfTotal.label} share={share} help={help.share_of_total} />}
      </SectionTitle>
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
              tone={cell.tone}
            />
          ))}
        </KpiGrid>
      </div>
    </section>
  )
}

// All KPI sections of a sales page. `sections` = the page's KPI_SECTIONS (each `id` is a key in the
// API response, e.g. 'total', 'products', 'treatments'); `help` = { [id]: { [key]: explanation } }.
// filters: the page filters (a section's share line hides when its `hideWhenFilter` is in use).
export default function SalesKpiSections({ query, sections, help = {}, scope, filters = {} }) {
  // The share line for a section, or null when the section has none or the filter makes it meaningless.
  const shareFor = (config) =>
    config.shareOfTotal && !filters[config.shareOfTotal.hideWhenFilter]?.length ? query.data.share_of_total : null

  // While loading: one skeleton per section, in the same layout (hero block + six cards).
  if (query.isPending) {
    return (
      <div className="space-y-10">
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
    <div className={`theme-fade space-y-10 ${refreshing ? 'opacity-50' : ''}`} aria-busy={refreshing}>
      {sections.map((config) => (
        <KpiSection
          key={config.id}
          config={config}
          data={query.data[config.id]}
          help={help[config.id]}
          scope={scope}
          share={shareFor(config)}
        />
      ))}
    </div>
  )
}
