// Chart legend, the same look on every chart: one glass pill per series with a sample of how it
// is drawn. items: [{ key, label, swatch?, colour?, faded? }]: swatch = Tailwind classes for a line
// sample ("w-5 border-t-2 …") or a dot; or colour = a CSS colour for a small square (faded = 30%).
export default function ChartLegend({ items }) {
  return (
    <ul className="mb-3 flex min-h-7 flex-wrap items-center gap-2 text-xs text-body" aria-hidden="true">
      {items.map((item) => (
        <li
          key={item.key}
          className="glass glass-capsule inline-flex h-7 items-center gap-2 rounded-full px-2.5 font-medium"
        >
          {item.swatch ? (
            <span className={`shrink-0 ${item.swatch}`} />
          ) : (
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-sm ${item.faded ? 'opacity-30' : ''}`}
              style={{ background: item.colour }}
            />
          )}
          {item.label}
        </li>
      ))}
    </ul>
  )
}
