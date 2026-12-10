import { lazy, Suspense, useState } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import KpiCard from '../../components/KpiCard.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import { LoadingBlock } from '../../components/StateViews.jsx'
import { formatMonth } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import CustomerTypesTable from './CustomerTypesTable.jsx'
import {
  CUSTOMER_TYPE_CARDS,
  CUSTOMER_TYPES,
  formatShare,
  GIFT_MODES,
  sharePoints,
  SHARE_TYPES,
  SHOPIFY_TAG,
} from './ecommerceConfig.js'
import { CUSTOMER_TYPE_HELP } from './metricHelp.js'

// lazy: the chart library downloads separately, after the rest of the page shows.
const CustomerSalesChart = lazy(() => import('./CustomerSalesChart.jsx'))
const ReturningShareChart = lazy(() => import('./ReturningShareChart.jsx'))

const EMPTY_MESSAGE = 'No online store sales for these months.'
const WIDE_AFTER_MONTHS = 18

// "New vs returning customers" (Shopify orders in BigQuery): score cards for the latest full month,
// sales per month, the returning (or new) customers' share of sales, and a month table.
// One switch shows every number with or without gift cards (both worked out in the backend).
export default function CustomerTypesSection({ query }) {
  const [modeValue, setModeValue] = useState('all')
  const [shareValue, setShareValue] = useState('returning')
  const share = SHARE_TYPES.find((s) => s.value === shareValue)
  const mode = GIFT_MODES.find((m) => m.value === modeValue)
  const data = query.data
  const isEmpty = (d) => d.months.length === 0
  // Long ranges (more than 18 months): both charts full width, one above the other, so bars stay readable
  const wide = (data?.months.length ?? 0) > WIDE_AFTER_MONTHS

  // Hover help: in "Without gift cards" mode each card also says what is left out
  const helpFor = (key) =>
    modeValue === 'without_gift'
      ? { ...CUSTOMER_TYPE_HELP[key], note: CUSTOMER_TYPE_HELP.gift.text }
      : CUSTOMER_TYPE_HELP[key]

  return (
    <section>
      <SectionTitle title="New vs returning customers" tags={[SHOPIFY_TAG, SOURCE_TAG]}>
        <SegmentedControl
          label="Gift cards"
          options={GIFT_MODES.map(({ value, label }) => ({ value, label }))}
          value={modeValue}
          onChange={setModeValue}
        />
      </SectionTitle>
      <StaleWarning status={data?.status} className="mb-2.5" />

      {/* Latest full month vs the same month last year */}
      {data?.highlight && (
        <div className="mb-4">
          <p className="mb-2 px-1 text-xs text-subtle">
            {formatMonth(data.highlight.month)}, the latest full month, vs the same month last year
          </p>
          <div className="kpi-grid grid grid-cols-2 gap-3 xl:grid-cols-3">
            {CUSTOMER_TYPE_CARDS.map((card, i) => (
              <KpiCard
                key={card.key}
                tone={card.tone}
                icon={card.icon}
                label={card.label}
                help={helpFor(card.key)}
                kpi={data.highlight[mode.value][card.key]}
                format={card.format}
                delay={i * 60}
              />
            ))}
          </div>
        </div>
      )}

      <div className={`grid gap-4 ${wide ? '' : 'xl:grid-cols-5'}`}>
        <div className={`min-w-0 ${wide ? '' : 'xl:col-span-3'}`}>
          <ChartCard
            title="Sales per month"
            subtitle="Online sales from new and returning customers"
            query={query}
            isEmpty={isEmpty}
            emptyMessage={EMPTY_MESSAGE}
          >
            {(d) => (
              <>
                <Legend items={[...CUSTOMER_TYPES.map((t) => ({ label: t.label, colour: t.colour })), LAST_YEAR]} />
                <Suspense fallback={<LoadingBlock height="h-60" />}>
                  <CustomerSalesChart months={d.months} mode={mode} />
                </Suspense>
              </>
            )}
          </ChartCard>
        </div>
        <div className={`min-w-0 ${wide ? '' : 'xl:col-span-2'}`}>
          <ChartCard
            title={share.title}
            subtitle="Share of online sales, per month"
            actions={
              <SegmentedControl
                label="Customers"
                options={SHARE_TYPES.map(({ value, label }) => ({ value, label }))}
                value={shareValue}
                onChange={setShareValue}
              />
            }
            query={query}
            isEmpty={isEmpty}
            emptyMessage={EMPTY_MESSAGE}
          >
            {(d) => (
              <>
                <ShareHighlight highlight={d.highlight} mode={mode} share={share} />
                <Legend items={[{ label: 'This year', colour: share.colour }, LAST_YEAR]} />
                <Suspense fallback={<LoadingBlock height="h-60" />}>
                  <ReturningShareChart months={d.months} mode={mode} share={share} compact={!wide} />
                </Suspense>
              </>
            )}
          </ChartCard>
        </div>
      </div>

      <div className="mt-4">
        <ChartCard
          title="Each month"
          subtitle="Newest month first"
          query={query}
          isEmpty={isEmpty}
          emptyMessage={EMPTY_MESSAGE}
          flush
        >
          {(d) => <CustomerTypesTable months={d.months} mode={mode} />}
        </ChartCard>
      </div>
    </section>
  )
}

const LAST_YEAR = { label: 'Last year', dashed: true }

// "Nov 2026  81.5%  ▼ −0.9 pts vs 82.4% last year", from the API.
function ShareHighlight({ highlight, mode, share }) {
  const kpi = highlight?.[mode.value]?.[share.field]
  if (!kpi) return null
  return (
    <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="text-xs font-medium text-subtle">{formatMonth(highlight.month)}</span>
      <span className="font-display text-xl font-bold tracking-[-0.015em] text-heading">{formatShare(kpi.value)}</span>
      {kpi.change !== null && (
        <span className="text-xs text-subtle">
          {sharePoints(kpi.change)} vs {formatShare(kpi.previous)} last year
        </span>
      )}
    </div>
  )
}

// Liquid-glass legend pills (same look as the other charts).
function Legend({ items }) {
  const pill = 'glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium'
  return (
    <div className="mb-3 flex flex-wrap gap-2 text-xs text-body" aria-hidden="true">
      {items.map((item) => (
        <span key={item.label} className={pill}>
          {item.dashed ? (
            <span className="w-4 border-t-2 border-dashed border-[var(--eb-subtle)]" />
          ) : (
            <span className="h-2 w-2 rounded-full" style={{ background: `var(--eb-chart-${item.colour + 1})` }} />
          )}
          {item.label}
        </span>
      ))}
    </div>
  )
}
