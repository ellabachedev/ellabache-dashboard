import { fromIsoDate, monthWeeks } from '../utils/dates.js'

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

// "2026-12-01" -> "December 2026"
const monthTitle = (monthIso) =>
  fromIsoDate(monthIso).toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })

// "2026-12-08" -> "Tuesday 8 December 2026" (read out by screen readers)
const dayName = (iso) =>
  fromIsoDate(iso).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

// One month of the date picker, Shopify style: start and end days are filled navy circles, the days
// between sit on a clear blue band (--eb-range-bg). ISO strings compare correctly as text, so "a < b" works.
// start / end: the chosen range (end may be null while picking); preview: the day under the mouse.
export default function CalendarMonth({ month, start, end, preview, max, onPick, onHover }) {
  // While only the start is chosen, show the range up to the hovered day
  const last = end ?? (preview && start && preview > start ? preview : null)

  return (
    <div className="w-full min-w-0">
      <p className="mb-1.5 text-center text-xs font-semibold text-heading">{monthTitle(month)}</p>
      <table className="w-full border-collapse text-center text-xs" role="grid">
        <thead>
          <tr>
            {WEEKDAYS.map((day) => (
              <th key={day} scope="col" className="pb-1 text-[10px] font-medium text-subtle">
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(month).map((week) => (
            <tr key={week.find(Boolean)}>
              {week.map((iso, i) => {
                if (!iso) return <td key={`blank-${i}`} />
                const isEdge = iso === start || iso === last
                const inside = start && last && iso > start && iso < last
                const disabled = max && iso > max
                // The band runs between the two ends; each end gets half a band towards the middle
                const band = inside
                  ? 'bg-[var(--eb-range-bg)]'
                  : start && last && start !== last && iso === start
                    ? 'bg-[linear-gradient(to_right,transparent_50%,var(--eb-range-bg)_50%)]'
                    : start && last && start !== last && iso === last
                      ? 'bg-[linear-gradient(to_left,transparent_50%,var(--eb-range-bg)_50%)]'
                      : ''
                return (
                  <td key={iso} className={`p-0 py-px ${band}`}>
                    <button
                      type="button"
                      disabled={disabled}
                      aria-label={dayName(iso)}
                      aria-pressed={Boolean(isEdge || inside)}
                      onClick={() => onPick(iso)}
                      onMouseEnter={() => onHover(iso)}
                      className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full tabular-nums transition-colors duration-150 focus:outline-none focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-30 ${
                        isEdge
                          ? 'bg-[var(--eb-btn-primary-bg)] font-semibold text-[var(--eb-btn-primary-ink)]'
                          : inside
                            ? 'font-medium text-[var(--eb-range-ink)] hover:bg-[var(--eb-range-hover)]'
                            : 'text-heading hover:bg-[var(--eb-popover-row-hover)]'
                      }`}
                    >
                      {Number(iso.slice(8, 10))}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
