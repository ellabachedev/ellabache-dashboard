import { formatDate, formatDateRange } from '../../utils/format.js'
import ProductThumb from './ProductThumb.jsx'

const dayNumber = (iso) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000

// Gift type as a small capsule, same colours as the gift charts: Bonus Mini (blue) / GWP (purple) /
// anything else (grey).
export function TypeBadge({ type }) {
  const tone =
    type === 'GWP'
      ? 'bg-[color-mix(in_srgb,var(--eb-chart-4)_14%,transparent)] text-[var(--eb-chart-4)]'
      : type === 'Bonus Mini'
        ? 'bg-[color-mix(in_srgb,var(--eb-chart-1)_14%,transparent)] text-[var(--eb-chart-1)]'
        : 'bg-raised text-subtle'
  return (
    <span className={`rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold whitespace-nowrap ${tone}`}>{type}</span>
  )
}

// The offer: gift photos (at most 3, overlapping; names on hover) and the BOGOS name.
export function OfferCell({ offer, muted }) {
  const names = offer.gifts.map((g) => g.title ?? g.sku)
  const extra = offer.gifts.length - 3
  return (
    <div className="flex items-center gap-3">
      {/* Gift photos; hover shows the gift names */}
      <div className="flex shrink-0 items-center -space-x-2" title={names.join(', ')}>
        {offer.gifts.slice(0, 3).map((g) => (
          <ProductThumb key={g.sku} url={g.image_url} title={g.title ?? g.sku} size={32} />
        ))}
        {extra > 0 && (
          <span className="z-10 flex size-8 items-center justify-center rounded-lg bg-raised text-[0.6875rem] font-semibold text-subtle ring-1 ring-line">
            +{extra}
          </span>
        )}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className={`truncate ${muted ? '' : 'font-semibold text-heading'}`} title={offer.name}>
            {offer.name}
          </span>
        </div>
        {names.length === 0 && (
          <p className="mt-0.5 truncate text-xs text-subtle">No product codes in the BOGOS name</p>
        )}
      </div>
    </div>
  )
}

// When the gifts were given (first – last day in these dates) with a slim bar showing where
// that falls in the chosen dates. Live offers not given lately get a hint.
export function GivenCell({ offer, start, end }) {
  if (!offer.first_given) {
    return <span className="text-xs text-subtle">Not given in these dates</span>
  }
  const total = dayNumber(end) - dayNumber(start) + 1
  const left = ((dayNumber(offer.first_given) - dayNumber(start)) / total) * 100
  const width = ((dayNumber(offer.last_given) - dayNumber(offer.first_given) + 1) / total) * 100
  // On in BOGOS, but no order got these gifts in the last 2 days of the chosen dates
  const quiet = offer.live && dayNumber(end) - dayNumber(offer.last_given) >= 2
  return (
    <div>
      <p className="mb-1 text-xs whitespace-nowrap">{formatDateRange(offer.first_given, offer.last_given)}</p>
      <div className="relative h-1.5 w-full min-w-28 overflow-hidden rounded-full bg-raised" aria-hidden="true">
        <span
          className={`absolute inset-y-0 rounded-full ${offer.id === null ? 'bg-chart-muted' : 'bg-accent-gradient'}`}
          style={{ left: `${Math.max(left, 0)}%`, width: `${Math.max(width, 1.5)}%` }}
        />
      </div>
      {quiet && (
        <p className="mt-1 text-[0.6875rem] whitespace-nowrap text-warning-ink">
          Not given since {formatDate(offer.last_given).replace(/ \d{4}$/, '')}
        </p>
      )}
    </div>
  )
}
