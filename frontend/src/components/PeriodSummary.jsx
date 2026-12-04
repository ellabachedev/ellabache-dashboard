import { formatDateRange, formatUpdatedTime } from '../utils/format.js'
import PeriodChip from './PeriodChip.jsx'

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
      <PeriodChip current={current} previous={previous} toDate={toDate} />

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
