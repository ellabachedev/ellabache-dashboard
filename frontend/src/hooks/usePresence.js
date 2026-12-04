import { useEffect, useState } from 'react'

// Keeps a popup on screen a moment after it is closed, so it can fade out instead of vanishing.
// open: whether the popup should be shown. Returns { mounted, state }:
//   mounted = render the popup at all; state = 'open' | 'closed' (use as data-state for the .pop animation).
export function usePresence(open, exitMs = 160) {
  const [mounted, setMounted] = useState(open)

  // Opening: show it straight away (React's "update state while rendering" pattern).
  if (open && !mounted) setMounted(true)

  // Closing: wait for the fade-out, then remove it.
  useEffect(() => {
    if (open || !mounted) return undefined
    const timer = setTimeout(() => setMounted(false), exitMs)
    return () => clearTimeout(timer)
  }, [open, mounted, exitMs])

  return { mounted: open || mounted, state: open ? 'open' : 'closed' }
}
