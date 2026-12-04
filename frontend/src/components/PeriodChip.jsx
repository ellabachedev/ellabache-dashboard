import { CalendarDays } from 'lucide-react'

// Glass capsule with a period: calendar icon, the dates in bold, a "To date" badge while the period is
// still running, and (optional) a divider + the period it is compared with.
// Used under the page title (with the comparison) and on chart panels (dates only, as the panels
// themselves do not compare with last year). small = the slightly smaller size for chart panels.
// details (optional): [{ label, icon }] extra facts (e.g. "Top 10", "All product lines"), each after
// a thin divider inside the same capsule.
export default function PeriodChip({ current, previous, toDate = false, small = false, details = [] }) {
  const size = small ? 'h-7 gap-2 px-2.5 text-[0.6875rem]' : 'h-8 gap-2.5 px-3 text-xs'
  return (
    <span className={`glass glass-capsule inline-flex items-center whitespace-nowrap rounded-full ${size}`}>
      <CalendarDays size={small ? 13 : 14} strokeWidth={2} aria-hidden="true" className="text-accent" />
      <span className="font-semibold text-heading">{current}</span>
      {toDate && (
        <span className="rounded-full bg-accent-subtle px-2 py-0.5 text-[0.6875rem] font-semibold text-accent-ink">
          To date
        </span>
      )}
      {previous && (
        <>
          {/* Thin divider between this period and the comparison */}
          <span aria-hidden="true" className="h-3.5 w-px bg-line" />
          <span className="text-subtle">
            vs <span className="text-body">{previous}</span>
          </span>
        </>
      )}
      {details.map(({ label, icon: Icon }) => (
        <span key={label} className="contents">
          <span aria-hidden="true" className="h-3.5 w-px bg-line" />
          <span className="inline-flex items-center gap-1 text-body">
            {Icon && <Icon size={small ? 12 : 13} strokeWidth={2} aria-hidden="true" className="text-subtle" />}
            {label}
          </span>
        </span>
      ))}
    </span>
  )
}
