import { EmptyBlock, ErrorBlock, LoadingBlock } from './StateViews.jsx'
// skeleton (optional): placeholder in the shape of this panel's content (components/Skeleton.jsx),
// shown under the header while the data loads. Without it: a generic chart-shaped skeleton.
import { toIsoDate } from '../utils/dates.js'
import { formatDateRange } from '../utils/format.js'
import PeriodChip from './PeriodChip.jsx'
import { TagList } from './Tag.jsx'

// Panel with a header (title, meta tags) that shows loading / error / empty states.
// `query` is a TanStack Query result; `isEmpty(data)` decides when to show `emptyMessage`.
// `period` (optional): { start, end } ISO dates, shown first as a glass date chip ("To date" if running).
// `tags`: [{ label, icon, tone }] extra facts (scope, top N …): inside the date capsule when there is a
// period, otherwise as separate capsule chips.
// `actions` sits on the right of the header (e.g. a search box).
// `flush` lets content (e.g. a table) run edge to edge under the header.
// While new data loads, the old content stays visible at reduced opacity (no flashing).
export default function ChartCard({
  title,
  period,
  subtitle,
  tags,
  query,
  isEmpty,
  emptyMessage,
  actions,
  flush = false,
  skeleton,
  children,
}) {
  const empty = !query.isPending && !query.isError && isEmpty?.(query.data)
  let body
  if (query.isPending) body = skeleton ?? <LoadingBlock height="h-64" />
  else if (query.isError) body = <ErrorBlock error={query.error} onRetry={query.refetch} />
  else if (empty) body = <EmptyBlock message={emptyMessage} />
  // data-in: the content fades up from a soft blur into focus when it first appears (theme/motion.css)
  else body = <div className="data-in h-full">{children(query.data)}</div>

  const refreshing = query.isFetching && !query.isPending
  // A flush panel's own skeleton (the table) brings its own padding, like the real table.
  const padded = !flush || (query.isPending && !skeleton) || query.isError || empty

  return (
    <section className="theme-fade card-surface flex h-full flex-col overflow-hidden">
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pb-4 pt-5 sm:px-6">
        <div className="min-w-0">
          <div>
            <h3 className="font-display text-base font-bold tracking-[-0.01em] text-heading">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-subtle">{subtitle}</p>}
            {/* With a period: dates + other facts in one liquid-glass capsule. Without: separate chips. */}
            {period ? (
              <div className="mt-2.5 flex">
                <PeriodChip
                  small
                  current={formatDateRange(period.start, period.end)}
                  toDate={period.end >= toIsoDate(new Date())}
                  details={tags ?? []}
                />
              </div>
            ) : (
              <TagList tags={tags} defaultTone="chip" className="mt-2.5" />
            )}
          </div>
        </div>
        {actions}
      </header>
      <div
        className={`theme-fade flex-1 ${padded ? 'px-5 pb-6 sm:px-6' : ''} ${refreshing ? 'opacity-50' : ''}`}
        aria-busy={refreshing}
      >
        {body}
      </div>
    </section>
  )
}
