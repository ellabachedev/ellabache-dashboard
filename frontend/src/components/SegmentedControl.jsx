// A row of joined buttons where one is selected (Polaris segmented button; styles in theme/buttons.css).
// options: [{ value, label, count? }]; value: the selected value; onChange(value).
// count (optional): a small liquid-glass number badge at the top right of the label (.seg-badge).
export default function SegmentedControl({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="btn-group">
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`btn btn-secondary ${active ? 'is-pressed' : ''}`}
          >
            {option.label}
            {option.count !== undefined && <span className="seg-badge">{option.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
