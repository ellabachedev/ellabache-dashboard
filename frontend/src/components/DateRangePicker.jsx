import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePresence } from '../hooks/usePresence.js'
import { addMonths, datePresets, daysInRange, ONE_YEAR_DAYS, presetFor, toIsoDate } from '../utils/dates.js'
import { formatDateRange } from '../utils/format.js'
import Button from './Button.jsx'
import CalendarMonth from './CalendarMonth.jsx'

const WIDTH = 600 // popover width on wide screens (px)

// The calendar opens with the end date's month on the right (the only month shown on phones)
const firstMonthFor = (end) => addMonths(end, -1)

// Shopify-style date range picker: one button ("Last 30 days" or "1 Oct – 25 Nov 2026") that opens
// a panel with quick choices on the left and a two-month calendar on the right. Click the first
// day, then the last day; nothing changes on the page until Apply. Drawn at page level (a portal)
// so its frosted blur works, like the filter menus.
// maxDays (optional): the longest range the page accepts; Apply stays off for longer ranges.
export default function DateRangePicker({ start, end, onChange, maxDays }) {
  const [open, setOpen] = useState(false)
  // The range being picked ("draft"); end is null after the first click
  const [draft, setDraft] = useState({ start, end })
  const [month, setMonth] = useState(() => firstMonthFor(end))
  const [hover, setHover] = useState(null)
  const [place, setPlace] = useState(null)
  const buttonRef = useRef(null)
  const panelRef = useRef(null)
  const panel = usePresence(open)
  const today = toIsoDate(new Date())
  const presets = datePresets()
  const tooLong = Boolean(maxDays && draft.end && daysInRange(draft.start, draft.end) > maxDays)

  // Under the button; on narrow screens the panel takes the screen width minus 16px each side
  const placeUnderButton = () => {
    const rect = buttonRef.current.getBoundingClientRect()
    const width = Math.min(WIDTH, window.innerWidth - 32)
    setPlace({ top: rect.bottom + 8, left: Math.max(16, Math.min(rect.left, window.innerWidth - width - 16)), width })
    return rect
  }

  const show = () => {
    setDraft({ start, end })
    setMonth(firstMonthFor(end))
    placeUnderButton()
    setOpen(true)
  }

  // Close (without applying) on a click outside or Escape; follow the button when the page scrolls
  useEffect(() => {
    if (!open) return undefined
    const close = (event) => {
      const inside = buttonRef.current?.contains(event.target) || panelRef.current?.contains(event.target)
      if (event.key === 'Escape' || (event.type === 'mousedown' && !inside)) setOpen(false)
    }
    const follow = (event) => {
      if (panelRef.current?.contains(event.target)) return
      const rect = placeUnderButton()
      if (rect.bottom < 0 || rect.top > window.innerHeight) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    window.addEventListener('scroll', follow, true)
    window.addEventListener('resize', follow)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
      window.removeEventListener('scroll', follow, true)
      window.removeEventListener('resize', follow)
    }
  }, [open])

  // First click = start day; second click = end day (a day before the start restarts the range)
  const pick = (iso) =>
    setDraft((d) => (d.end === null && iso >= d.start ? { start: d.start, end: iso } : { start: iso, end: null }))

  const choosePreset = (preset) => {
    setDraft({ start: preset.start, end: preset.end })
    setMonth(firstMonthFor(preset.end))
  }

  // Typed dates: keep the range valid (start never after end)
  const typeDate = (which, value) => {
    if (!value) return
    const next = { ...draft, end: draft.end ?? draft.start, [which]: value }
    if (next.start > next.end) next[which === 'start' ? 'end' : 'start'] = value
    setDraft(next)
    setMonth(firstMonthFor(next.end))
  }

  const apply = () => {
    onChange(draft.start, draft.end ?? draft.start)
    setOpen(false)
  }

  const current = presetFor(start, end)
  const draftPreset = draft.end ? presetFor(draft.start, draft.end) : null
  const calendar = { start: draft.start, end: draft.end, preview: hover, max: today, onPick: pick, onHover: setHover }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Date range: ${formatDateRange(start, end)}`}
        onClick={() => (open ? setOpen(false) : show())}
        className="btn btn-secondary"
      >
        <CalendarDays size={14} aria-hidden="true" className="text-subtle" />
        {current ? current.label : formatDateRange(start, end)}
        <ChevronDown size={13} aria-hidden="true" className="text-subtle" />
      </button>

      {panel.mounted &&
        place &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label="Choose a date range"
            data-state={panel.state}
            style={{ top: place.top, left: place.left, width: place.width }}
            className="pop ios-popover fixed z-50 flex max-h-[calc(100vh-6rem)] flex-col overflow-y-auto"
          >
            <div className="flex min-h-0 flex-col sm:flex-row">
              {/* Quick choices: a list on wide screens, a drop-down on phones */}
              <ul className="hidden w-36 shrink-0 border-r border-line p-1 pt-2.5 sm:block">
                {presets.map((preset) => (
                  <li key={preset.id}>
                    <button
                      type="button"
                      aria-pressed={draftPreset?.id === preset.id}
                      onClick={() => choosePreset(preset)}
                      className={`ios-row w-full rounded-lg px-2 py-1 text-left text-xs transition-colors focus:outline-none focus-visible:bg-[var(--eb-popover-row-hover)] ${
                        draftPreset?.id === preset.id
                          ? 'bg-[var(--eb-range-bg)] font-semibold text-[var(--eb-range-ink)]'
                          : 'text-heading'
                      }`}
                    >
                      {preset.label}
                    </button>
                  </li>
                ))}
              </ul>

              <div className="min-w-0 flex-1 p-3 pt-4">
                <select
                  aria-label="Quick date range"
                  value={draftPreset?.id ?? ''}
                  onChange={(event) => choosePreset(presets.find((p) => p.id === event.target.value))}
                  className="field mb-2.5 h-7 w-full px-2 text-xs sm:hidden"
                >
                  <option value="" disabled>
                    Custom
                  </option>
                  {presets.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>

                {/* Start → end as typed dates */}
                <div className="mb-2.5 flex items-center gap-2">
                  {['start', 'end'].map((which) => (
                    <label key={which} className="flex-1 text-[11px] font-medium text-subtle">
                      {which === 'start' ? 'Start date' : 'End date'}
                      <input
                        type="date"
                        value={draft[which] ?? ''}
                        max={today}
                        onChange={(event) => typeDate(which, event.target.value)}
                        className="field mt-1 h-7 w-full px-2 text-xs text-heading"
                      />
                    </label>
                  ))}
                </div>

                {/* Two months side by side (one on phones), with arrows to move a month at a time */}
                <div className="relative flex justify-between gap-4 [&>*]:flex-1" onMouseLeave={() => setHover(null)}>
                  <Button
                    icon
                    size="sm"
                    variant="ghost"
                    aria-label="Previous month"
                    onClick={() => setMonth(addMonths(month, -1))}
                    className="absolute top-0 left-0"
                  >
                    <ChevronLeft size={15} />
                  </Button>
                  <Button
                    icon
                    size="sm"
                    variant="ghost"
                    aria-label="Next month"
                    onClick={() => setMonth(addMonths(month, 1))}
                    className="absolute top-0 right-0"
                  >
                    <ChevronRight size={15} />
                  </Button>
                  <div className="hidden sm:block">
                    <CalendarMonth month={month} {...calendar} />
                  </div>
                  <CalendarMonth month={addMonths(month, 1)} {...calendar} />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-line px-3 py-2">
              <p className={`mr-auto text-xs ${tooLong ? 'font-medium text-danger' : 'text-subtle'}`}>
                {tooLong
                  ? `Pick up to ${maxDays === ONE_YEAR_DAYS ? '1 year' : `${maxDays} days`} on this page`
                  : draft.end
                    ? formatDateRange(draft.start, draft.end)
                    : 'Now pick the end date'}
              </p>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="primary" disabled={!draft.end || tooLong} onClick={apply}>
                Apply
              </Button>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
