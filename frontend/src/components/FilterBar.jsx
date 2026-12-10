import { X } from 'lucide-react'
import DateRangePicker from './DateRangePicker.jsx'
import MultiSelect from './MultiSelect.jsx'

// One compact row above everything it controls (Shopify style, owner's choice 8 Dec 2026):
//   [calendar Last 30 days v] | [pill per filter ...]  x Clear all
// The date button opens one picker with quick choices and a from-to calendar (DateRangePicker).
// fields: [{ name: 'state', label: 'State' }, ...]; options: { state: ['NSW', ...] }.
// extra (optional): a page's own switch shown after the dates, e.g. Trends' channel switch.
// maxDays (optional): longest date range the page accepts (see DateRangePicker).
export default function FilterBar({ filters, fields, options, onFilterChange, onDateChange, onClear, extra, maxDays }) {
  const activeCount = fields.filter((field) => filters[field.name].length > 0).length

  return (
    // relative z-30: glass (backdrop blur) creates its own layer, so lift the filter bar above the
    // sections below it; otherwise its open menus would slide underneath the score cards.
    <section
      aria-label="Filters"
      className="theme-fade glass glass-panel relative z-30 flex flex-wrap items-center gap-1.5 px-3 py-2"
    >
      <DateRangePicker start={filters.start_date} end={filters.end_date} onChange={onDateChange} maxDays={maxDays} />

      {extra && (
        <>
          <span
            aria-hidden="true"
            className="mx-1.5 hidden h-5 w-px bg-[color-mix(in_srgb,var(--eb-heading)_12%,transparent)] sm:block"
          />
          {extra}
        </>
      )}

      {/* A page with dates only (e.g. Gift products) has no filter pills */}
      {fields.length > 0 && (
        <span
          aria-hidden="true"
          className="mx-1.5 hidden h-5 w-px bg-[color-mix(in_srgb,var(--eb-heading)_12%,transparent)] sm:block"
        />
      )}
      {/* Pills (+ Clear all). Phones: one row you swipe sideways, fading at the right edge, so the
          bar stays two lines instead of wrapping into four. Wider screens: "contents" removes this
          wrapper, so the pills sit in the same row as the dates. */}
      <div className="flex w-full items-center gap-1.5 overflow-x-auto [mask-image:linear-gradient(to_right,black_88%,transparent)] [scrollbar-width:none] sm:contents [&::-webkit-scrollbar]:hidden [&>*]:shrink-0">
        {fields.map((field) => (
          <MultiSelect
            key={field.name}
            label={field.label}
            options={options?.[field.name] ?? []}
            selected={filters[field.name]}
            onChange={(value) => onFilterChange(field.name, value)}
          />
        ))}
        {/* Only when a filter is on */}
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="ml-1 flex h-7 items-center gap-1 rounded-full px-2 text-xs font-semibold text-accent transition-opacity hover:opacity-75 focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
          >
            <X size={12} aria-hidden="true" />
            Clear all
          </button>
        )}
      </div>
    </section>
  )
}
