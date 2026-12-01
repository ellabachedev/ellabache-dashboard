import { CalendarDays } from 'lucide-react'
import { formatDateRange, formatUpdatedTime } from '../utils/format.js'

// The line under the page title: one chip with this period (bold, "To date" badge while the
// period is still running) and the period it is compared with, then a quiet "Updated …" status.
// period: the API's period object; status: the API's data status (fetched_at, stale).
// labels (optional): { current, previous } text to show instead of day ranges (e.g. months).
export default function PeriodSummary({ period, status, toDate = false, labels }) {
  if (!period && !labels) return null
  const current = labels?.current ?? formatDateRange(period.start_date, period.end_date)
  const previous = labels?.previous ?? formatDateRange(period.previous_start_date, period.previous_end_date)

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="inline-flex h-8 items-center gap-2.5 whitespace-nowrap rounded-full bg-card px-3 text-xs shadow-card">
        <CalendarDays size={14} strokeWidth={2} aria-hidden="true" className="text-accent" />
        <span className="font-semibold text-heading">{current}</span>
        {toDate && (
          <span className="rounded-full bg-accent-subtle px-2 py-0.5 text-[0.6875rem] font-semibold text-accent-ink">
            To date
          </span>
        )}
        {/* Thin divider between this period and the comparison */}
        <span aria-hidden="true" className="h-3.5 w-px bg-line" />
        <span className="text-subtle">
          vs <span className="text-body">{previous}</span>
        </span>
      </div>

      {/* "Updated …" only for fresh data; a stale copy shows the warning under the filters instead */}
      {status && !status.stale && (
        <span className="inline-flex items-center gap-1.5 text-xs text-subtle">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
          Updated {formatUpdatedTime(status.fetched_at)}
        </span>
      )}
    </div>
  )
}
