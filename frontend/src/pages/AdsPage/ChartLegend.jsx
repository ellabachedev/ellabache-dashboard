// Legend for the Ads charts, the same look on every chart: one glass pill per series with a
// sample of how it is drawn. items: [{ key, label, swatch }]; swatch = Tailwind classes for
// a line sample ("border-t-2 …") or a dot ("h-2.5 w-2.5 rounded-full …").
export default function ChartLegend({ items }) {
  return (
    <ul className="mb-3 flex min-h-7 flex-wrap items-center gap-2 text-xs text-body" aria-hidden="true">
      {items.map((item) => (
        <li
          key={item.key}
          className="glass glass-capsule inline-flex h-7 items-center gap-2 rounded-full px-2.5 font-medium"
        >
          <span className={`shrink-0 ${item.swatch}`} />
          {item.label}
        </li>
      ))}
    </ul>
  )
}
