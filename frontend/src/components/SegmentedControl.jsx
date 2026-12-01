// A row of joined buttons where one is selected (Polaris segmented button; styles in theme/buttons.css).
// options: [{ value, label }]; value: the selected value; onChange(value).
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
          </button>
        )
      })}
    </div>
  )
}
