import { CalendarDays } from 'lucide-react'
import { formatDateRange, formatMonth, formatUpdatedTime } from '../utils/format.js'

// True when the range is exactly one whole calendar month (1st to last day).
function isFullMonth(start, end) {
  const [year, month, day] = end.split('-').map(Number)
  const lastDay = new Date(year, month, 0).getDate()
  return start.slice(0, 7) === end.slice(0, 7) && start.endsWith('-01') && day === lastDay
}

// Shortest clear name for a period: "Nov 2026" for a whole month, otherwise "1–3 Dec 2026".
function periodText(start, end) {
  return isFullMonth(start, end) ? formatMonth(start) : formatDateRange(start, end)
}

// The line under the page title (owner's choice, 4 Dec 2026: compact, one line):
//   [calendar]  Nov 2026  vs Nov 2025  |  • Updated today, 11:11 am
//   [calendar]  1–3 Dec 2026  • TO DATE  vs 1–3 Dec 2025  |  • Updated …
// period: the API's period object; status: the API's data status (fetched_at, stale).
// toDate: the period is still running. labels (optional): { current, previous } text instead of
// dates (e.g. months on the Trends page).
export default function PeriodSummary({ period, status, toDate = false, labels }) {
  if (!period && !labels) return null
  const current = labels ? labels.current : periodText(period.start_date, period.end_date)
  const previous = labels ? labels.previous : periodText(period.previous_start_date, period.previous_end_date)
  const showUpdated = status && !status.stale

  return (
    // rounded-2xl, not rounded-full: one line still looks like a pill (16px = half its height), but when
    // it wraps onto two lines (narrow screens) the corners stay small, so the calendar icon is not
    // cut by a big round end.
    <div className="glass glass-capsule inline-flex max-w-full flex-wrap items-center gap-x-2.5 gap-y-1 rounded-2xl py-1 pr-3.5 pl-1.5 text-[0.8125rem] whitespace-nowrap">
      <span className="ios-icon ios-icon-sm" aria-hidden="true">
        <CalendarDays size={11} strokeWidth={2.25} />
      </span>

      <span className="font-display font-semibold tracking-[-0.01em] text-heading">{current}</span>

      {/* Hard rule: a period still running is labelled "to date", never shown as complete */}
      {toDate && (
        <span className="inline-flex items-center gap-1 text-[0.625rem] font-semibold tracking-[0.1em] text-accent uppercase">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 animate-pulse rounded-full bg-current motion-reduce:animate-none"
          />
          to date
        </span>
      )}

      {/* Comparison: the same dates one year earlier */}
      {previous && (
        <span className="text-subtle">
          vs <span className="text-body">{previous}</span>
        </span>
      )}

      {/* "Updated …" only for fresh data; a stale copy shows the warning under the filters instead */}
      {showUpdated && (
        <>
          <span aria-hidden="true" className="h-3.5 w-px bg-line" />
          <span className="inline-flex items-center gap-1.5 text-xs text-subtle">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
            Updated {formatUpdatedTime(status.fetched_at)}
          </span>
        </>
      )}
    </div>
  )
}
