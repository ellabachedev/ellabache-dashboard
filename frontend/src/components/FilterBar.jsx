import { ArrowRight, CalendarDays, CalendarRange, SlidersHorizontal, X } from 'lucide-react'
import { datePresets } from '../utils/dates.js'
import { formatDate } from '../utils/format.js'
import MultiSelect from './MultiSelect.jsx'

// Quick periods as joined buttons (Polaris segmented ButtonGroup). The selected one looks pressed.
function PeriodSwitch({ filters, onDateChange }) {
  return (
    <div role="group" aria-label="Quick date range" className="btn-group btn-group-grid">
      {datePresets().map((preset) => {
        const active = preset.start === filters.start_date && preset.end === filters.end_date
        return (
          <button
            key={preset.id}
            type="button"
            aria-pressed={active}
            onClick={() => onDateChange(preset.start, preset.end)}
            className={`btn btn-secondary ${active ? 'is-pressed' : ''}`}
          >
            {preset.label}
          </button>
        )
      })}
    </div>
  )
}

// Open the browser's calendar. Wrapped in try/catch: some browsers refuse outside a direct click.
function openPicker(input) {
  try {
    input.showPicker?.()
  } catch {
    // The browser opens its own picker instead (or the user can type the date).
  }
}

// One date as a button showing "1 Nov" or "25 Nov 2026". The real date input sits invisibly on
// top, so a click (or Enter / Space) opens the browser's calendar.
function DateField({ label, value, text, min, max, onChange, icon = false }) {
  return (
    // While its calendar is open / focused, the date turns into the navy water drop (buttons.css)
    <label className="btn btn-secondary">
      {icon && <CalendarDays size={14} aria-hidden="true" className="text-subtle" />}
      {text}
      <input
        type="date"
        aria-label={label}
        value={value}
        min={min}
        max={max}
        // An emptied field is ignored, so the range always has both dates.
        onChange={(event) => event.target.value && onChange(event.target.value)}
        onClick={(event) => openPicker(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            openPicker(event.currentTarget)
          }
        }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </label>
  )
}

// Exact dates as two joined buttons: [calendar 1 Nov | 25 Nov 2026].
// The year shows once when both dates are in the same year.
function DateRange({ filters, onDateChange }) {
  const sameYear = filters.start_date.slice(0, 4) === filters.end_date.slice(0, 4)
  const startText = sameYear ? formatDate(filters.start_date).replace(/ \d{4}$/, '') : formatDate(filters.start_date)
  return (
    <div role="group" aria-label="Date range" className="btn-group">
      <DateField
        icon
        label="From date"
        value={filters.start_date}
        text={startText}
        max={filters.end_date}
        onChange={(start) => onDateChange(start, filters.end_date)}
      />
      {/* "from → to" */}
      <span aria-hidden="true" className="flex items-center text-subtle">
        <ArrowRight size={13} />
      </span>
      <DateField
        label="To date"
        value={filters.end_date}
        text={formatDate(filters.end_date)}
        min={filters.start_date}
        onChange={(end) => onDateChange(filters.start_date, end)}
      />
    </div>
  )
}

// Small label at the start of each row ("Period", "Filters"), with an icon.
// On wide screens labels sit in a fixed left column so the controls line up; on phones they sit above.
function RowLabel({ icon: Icon, children, className = '' }) {
  return (
    <span className={`flex shrink-0 items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.06em] text-subtle uppercase sm:w-24 ${className}`}>
      <Icon size={13} aria-hidden="true" />
      {children}
    </span>
  )
}

// One structured panel above everything it controls:
//   row 1  PERIOD   [quick periods]            [from | to dates]
//   row 2  FILTERS  [capsule per filter …]     [n active · Clear all]
// fields: [{ name: 'state', label: 'State' }, ...]; options: { state: ['NSW', ...] }.
export default function FilterBar({ filters, fields, options, onFilterChange, onDateChange, onClear }) {
  const activeCount = fields.filter((field) => filters[field.name].length > 0).length

  return (
    // relative z-30: glass (backdrop blur) creates its own layer, so lift the filter bar above the
    // sections below it; otherwise its open menus would slide underneath the score cards.
    <section aria-label="Filters" className="theme-fade glass glass-panel relative z-30 px-4 py-1">
      <div className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:gap-3">
        <RowLabel icon={CalendarRange}>Period</RowLabel>
        <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
          <PeriodSwitch filters={filters} onDateChange={onDateChange} />
          <DateRange filters={filters} onDateChange={onDateChange} />
        </div>
      </div>

      {/* Hairline between the two rows */}
      <div aria-hidden="true" className="h-px bg-[color-mix(in_srgb,var(--eb-heading)_9%,transparent)]" />

      <div className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-start sm:gap-3">
        {/* Label column: "Filters", and under it "Clear all" when any filter is on (always has room there) */}
        <div className="flex shrink-0 items-center justify-between gap-2 sm:w-24 sm:flex-col sm:items-start sm:gap-0.5">
          {/* sm:h-8: same height as a capsule, so the label lines up with the first row of filters */}
          <RowLabel icon={SlidersHorizontal} className="sm:h-8">
            Filters
          </RowLabel>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="flex items-center gap-1 rounded-full text-xs font-semibold text-accent transition-opacity hover:opacity-75 focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X size={12} aria-hidden="true" />
              Clear all
            </button>
          )}
        </div>
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {fields.map((field) => (
            <MultiSelect
              key={field.name}
              label={field.label}
              options={options?.[field.name] ?? []}
              selected={filters[field.name]}
              onChange={(value) => onFilterChange(field.name, value)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
