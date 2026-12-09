// Skeleton placeholders (owner's choice, 4 Dec 2026): grey shapes in the layout of the real
// content, shown while it loads, so the page keeps its shape and reads as "data is coming".
// The shimmer and colours live in theme/motion.css (.skeleton). Screen readers hear "Loading…".

// One grey shape. className sets its size, e.g. "h-3 w-24".
export function Bone({ className = '', onHero = false }) {
  return <span aria-hidden="true" className={`block ${onHero ? 'skeleton-on-hero' : 'skeleton'} ${className}`} />
}

// Wrapper: tells screen readers the panel is loading.
function Loading({ className = '', children }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading…</span>
      {children}
    </div>
  )
}

// Varying widths so rows look like real labels, not a grid of identical bars.
const WIDTHS = ['w-3/5', 'w-2/5', 'w-1/2', 'w-1/3', 'w-2/5', 'w-1/2', 'w-1/4', 'w-1/3', 'w-2/5', 'w-1/4']
const BAR_WIDTHS = ['w-full', 'w-4/5', 'w-1/2', 'w-1/3', 'w-1/4', 'w-1/5', 'w-1/6', 'w-1/6', 'w-1/12', 'w-1/12']

// Generic chart area (charts, unknown content): a few lines and a block.
export function ChartSkeleton({ height = 'h-64' }) {
  return (
    <Loading className={`${height} flex flex-col justify-end gap-3`}>
      <Bone className="h-3 w-1/3" />
      <Bone className="h-full w-full rounded-2xl" />
    </Loading>
  )
}

// Ranked list (BarList): label + value per row, a slim bar under it, then the total line.
export function BarListSkeleton({ rows = 10 }) {
  return (
    <Loading>
      <div className="mb-4 flex justify-between">
        <Bone className="h-2.5 w-16" />
        <Bone className="h-2.5 w-20" />
      </div>
      <ul className="space-y-2.5">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i}>
            <div className="flex items-center justify-between gap-4">
              <Bone className={`h-3 ${WIDTHS[i % WIDTHS.length]}`} />
              <Bone className="h-3 w-14" />
            </div>
            <Bone className={`mt-1.5 h-1 ${BAR_WIDTHS[i % BAR_WIDTHS.length]}`} />
          </li>
        ))}
      </ul>
      <div className="mt-5 flex justify-between border-t border-line pt-3">
        <Bone className="h-3 w-28" />
        <Bone className="h-3 w-14" />
      </div>
    </Loading>
  )
}

// Table: a header row, then rows of a name and three numbers.
export function TableSkeleton({ rows = 8 }) {
  return (
    <Loading className="px-5 pb-5 sm:px-6">
      <div className="flex gap-6 border-b border-line py-2.5">
        <Bone className="h-2.5 w-10" />
        <Bone className="h-2.5 w-24" />
        <span className="flex-1" />
        <Bone className="h-2.5 w-14" />
        <Bone className="h-2.5 w-14" />
        <Bone className="hidden h-2.5 w-14 sm:block" />
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-6 border-b border-line py-2.5 last:border-0">
          <Bone className="h-3 w-4" />
          <Bone className={`h-3 ${WIDTHS[i % WIDTHS.length]} max-w-80`} />
          <span className="flex-1" />
          <Bone className="h-3 w-16" />
          <Bone className="h-3 w-10" />
          <Bone className="hidden h-3 w-10 sm:block" />
        </div>
      ))}
    </Loading>
  )
}

// "Salons vs Shopify" card: big number + change, then two channel rows.
export function ChannelSplitSkeleton() {
  return (
    <Loading>
      <Bone className="h-8 w-36 rounded-xl" />
      <Bone className="mt-2.5 h-3 w-44" />
      <div className="mt-4 space-y-4 border-t border-line pt-4">
        {['w-full', 'w-2/5'].map((bar) => (
          <div key={bar}>
            <div className="flex justify-between">
              <Bone className="h-3 w-24" />
              <Bone className="h-3 w-20" />
            </div>
            <Bone className={`mt-2.5 h-1.5 ${bar}`} />
            <div className="mt-2 flex justify-between">
              <Bone className="h-2.5 w-32" />
              <Bone className="h-2.5 w-16" />
            </div>
          </div>
        ))}
      </div>
    </Loading>
  )
}

// KPI section: the navy hero block beside six score cards (same grid as SalesKpiSections).
export function KpiSectionSkeleton() {
  return (
    <Loading>
      <Bone className="h-5 w-36 rounded-lg" />
      <Bone className="mt-2 h-3 w-72 max-w-full" />
      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <div className="bg-hero-total flex min-h-64 flex-col rounded-card p-5 xl:col-span-4">
          <Bone onHero className="h-3 w-24" />
          <Bone onHero className="mt-4 h-10 w-40 rounded-xl" />
          <Bone onHero className="mt-3 h-3 w-36" />
          <div className="mt-auto space-y-2.5 pt-6">
            <Bone onHero className="h-2 w-full" />
            <Bone onHero className="h-2 w-4/5" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:col-span-8">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="card-surface flex min-h-28 flex-col p-3.5">
              <Bone className="h-3 w-24" />
              <Bone className="mt-4 h-7 w-20 rounded-lg" />
              <Bone className="mt-auto h-2.5 w-28" />
            </div>
          ))}
        </div>
      </div>
    </Loading>
  )
}

// A row of score cards without a hero block (e.g. Ecommerce channels, NPS). className = grid columns.
export function KpiCardsSkeleton({ count = 5, className = 'grid-cols-2 lg:grid-cols-5' }) {
  return (
    <Loading>
      <div className={`grid gap-2.5 sm:gap-3 ${className}`}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="card-surface flex min-h-28 flex-col p-3 sm:p-4">
            <Bone className="h-3 w-24" />
            <Bone className="mt-4 h-7 w-20 rounded-lg" />
            <Bone className="mt-auto h-2.5 w-28" />
          </div>
        ))}
      </div>
    </Loading>
  )
}
