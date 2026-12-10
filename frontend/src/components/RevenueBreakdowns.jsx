import { useMemo } from 'react'
import { useSalesBreakdown } from '../hooks/useSalesQueries.js'
import { formatMoney } from '../utils/format.js'
import { SOURCE_TAG } from '../utils/salesPageConfig.js'
import BarList from './BarList.jsx'
import ChartCard from './ChartCard.jsx'
import SectionTitle from './SectionTitle.jsx'
import { BarListSkeleton } from './Skeleton.jsx'

// Left column heading for each breakdown.
const NAME_LABELS = { category: 'Category', state: 'State', salon: 'Salon', item: 'Item' }

// "Others" and "(No …)" / "(Unknown …)" buckets are not real categories: shown in grey. The API
// already lists them after the named rows, so a data gap never tops the list.
const isBucket = (label) => label === 'Others' || label.startsWith('(')

function BreakdownPanel({ page, filters, by, title, totalLabel, topN = 10 }) {
  const query = useSalesBreakdown(page, filters, by, topN)
  // useMemo: only rebuild the rows when new data arrives.
  const bars = useMemo(
    () =>
      (query.data?.bars ?? []).map((bar) => ({
        label: bar.label,
        value: bar.revenue,
        share: bar.share,
        muted: isBucket(bar.label),
      })),
    [query.data],
  )

  return (
    // No date chip: the page period is shown once, under the page title.
    <ChartCard
      title={title}
      subtitle={`Top ${topN} by sales`}
      skeleton={<BarListSkeleton />}
      query={query}
      isEmpty={(data) => data.bars.length === 0}
    >
      {(data) => (
        // Column layout so the total line sits at the bottom, even when the list is short.
        <div className="flex h-full flex-col">
          <BarList bars={bars} format={formatMoney} nameLabel={NAME_LABELS[by]} valueLabel="Sales" shareLabel="Share" />
          <div className="mt-auto pt-5">
            <div className="flex items-baseline justify-between border-t border-line pt-3 text-sm">
              <span className="text-body">{totalLabel}</span>
              <span className="tabular font-semibold text-heading">{formatMoney(data.total_revenue)}</span>
            </div>
          </div>
        </div>
      )}
    </ChartCard>
  )
}

// A row of ranked "Revenue by …" panels for a sales page.
// page: 'products' | 'treatments'; breakdowns: [{ by, title, topN? }] (topN default 10); totalLabel: e.g. "Total product revenue".
export default function RevenueBreakdowns({ page, filters, breakdowns, title, totalLabel }) {
  return (
    <section>
      <SectionTitle title={title} tags={[SOURCE_TAG]} />
      {/* 1 column on phones, 2 on mid widths (last panel spans both), 3 on wide screens */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {breakdowns.map((chart, index) => (
          // min-w-0: lets a panel shrink below its longest label (long names are cut with "…"),
          // so it never pushes the page wider than a phone screen.
          <div
            key={chart.by}
            className={`min-w-0 ${index === breakdowns.length - 1 ? 'md:col-span-2 xl:col-span-1' : ''}`}
          >
            <BreakdownPanel
              page={page}
              filters={filters}
              by={chart.by}
              title={chart.title}
              totalLabel={totalLabel}
              topN={chart.topN}
            />
          </div>
        ))}
      </div>
    </section>
  )
}
