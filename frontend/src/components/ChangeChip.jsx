import { Minus, Triangle } from 'lucide-react'
import { formatChange } from '../utils/format.js'

// Change vs the same dates last year, iOS Stocks style: a small filled triangle and the rate in
// green (up) or red (down), no background. Arrow AND colour, so it still reads in greyscale.
// onHero = drawn on a navy hero block (lighter green / red so it stays readable on navy).
// compact = rate only (no "vs … last year" text).
// formatRate (optional): how the change is written, e.g. in points for a score ("+3 pts").
// lowerIsBetter: a rise is bad (e.g. more unhappy customers), so up = red, down = green.
export default function ChangeChip({
  change,
  previousText,
  onHero = false,
  compact = false,
  formatRate = formatChange,
  lowerIsBetter = false,
}) {
  const note = onHero ? 'opacity-80' : 'text-subtle'
  if (change === null || change === undefined) {
    return <span className={`text-xs ${note}`}>No data last year</span>
  }
  const flat = change === 0
  const up = change > 0
  // good = the change is welcome (green); the arrow still shows the real direction
  const good = lowerIsBetter ? !up : up
  let colour = flat ? 'text-body' : good ? 'text-success-ink' : 'text-danger-ink'
  if (onHero) colour = flat ? 'text-white' : good ? 'text-[var(--eb-hero-up)]' : 'text-[var(--eb-hero-down)]'

  const rate = (
    <span
      className={`inline-flex items-center gap-1 text-[0.8125rem] font-semibold tabular-nums ${colour}`}
      title={compact ? 'Change vs same dates last year' : undefined}
    >
      {flat ? (
        <Minus size={11} strokeWidth={3} aria-hidden="true" />
      ) : (
        // Filled triangle: points up for growth, turned over for a fall
        <Triangle size={9} fill="currentColor" strokeWidth={0} aria-hidden="true" className={up ? '' : 'rotate-180'} />
      )}
      {formatRate(change)}
    </span>
  )
  if (compact) return rate
  return (
    <span
      className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"
      title={`Same dates last year: ${previousText}`}
    >
      {rate}
      {/* Says exactly what the second number is: the same dates last year */}
      <span className={`whitespace-nowrap ${note}`}>vs {previousText} last year</span>
    </span>
  )
}
