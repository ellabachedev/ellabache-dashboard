import { Gift } from 'lucide-react'
import { useState } from 'react'

// Shopify's image CDN resizes on request: ask for a small copy (2x the shown size, sharp on
// retina screens) instead of the full product photo.
function smallImage(url, px) {
  return `${url}${url.includes('?') ? '&' : '?'}width=${px * 2}`
}

// Product photo in a small rounded tile; a gift icon when there is no image (a gift not in the
// gift list yet) or it fails to load. size: shown size in px.
export default function ProductThumb({ url, title, size = 36 }) {
  const [failed, setFailed] = useState(false)
  const box = 'flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-line'
  const style = { width: size, height: size }
  if (!url || failed) {
    return (
      <span className={`${box} text-subtle`} style={style} aria-hidden="true">
        <Gift size={Math.round(size * 0.45)} strokeWidth={1.75} />
      </span>
    )
  }
  return (
    <span className={box} style={style}>
      <img
        src={smallImage(url, size)}
        alt={title}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
      />
    </span>
  )
}
