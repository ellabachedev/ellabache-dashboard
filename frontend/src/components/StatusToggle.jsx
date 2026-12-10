// iOS-style switch that only SHOWS a state (green = active). It cannot be clicked: the state
// belongs to another system (e.g. an offer is made active or inactive in BOGOS).
// on: true / false; label: what it is about (read aloud and shown on hover).
export default function StatusToggle({ on, label, source = 'BOGOS' }) {
  const state = on ? 'Active' : 'Inactive'
  return (
    <span
      role="switch"
      aria-checked={on}
      aria-readonly="true"
      aria-label={`${label}: ${state} in ${source}`}
      title={`${state} in ${source}${label ? `: ${label}` : ''} (change it in ${source})`}
      className="switch"
    />
  )
}
