import { YEAR_STYLES } from './ecommerceConfig.js'

// Legend for the one-line-per-year charts: newest year first, each with its line style.
// years: API `years` (oldest first).
export default function YearLegend({ years }) {
  if (years.length === 0) return null
  return (
    <div className="mb-3 flex flex-wrap gap-2 text-xs text-body" aria-hidden="true">
      {[...years].reverse().map((line, i) => (
        <span
          key={line.year}
          className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium"
        >
          <span className={`w-5 border-t-2 ${YEAR_STYLES[i].swatch}`} /> {line.year}
        </span>
      ))}
    </div>
  )
}
