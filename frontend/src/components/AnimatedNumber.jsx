import { useEffect, useRef, useState } from 'react'

const DURATION_MS = 1600
// iOS-like ease-out: quick start, gentle landing.
const easeOut = (t) => 1 - Math.pow(1 - t, 3)

// A big number that counts up when it first appears, and glides to the new value when the
// filters change. format: the same formatter the card uses (e.g. formatMoney).
// Switches off for people who set "reduce motion" (the final number shows straight away).
export default function AnimatedNumber({ value, format }) {
  const [shown, setShown] = useState(value === null || value === undefined ? value : 0)
  const fromRef = useRef(0)

  useEffect(() => {
    if (value === null || value === undefined) return undefined
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const from = fromRef.current
    let frame
    let start

    // requestAnimationFrame: the browser calls `step` once per screen refresh.
    const step = (time) => {
      if (reduceMotion) {
        setShown(value)
        fromRef.current = value
        return
      }
      start ??= time
      const progress = Math.min((time - start) / DURATION_MS, 1)
      const current = from + (value - from) * easeOut(progress)
      setShown(current)
      fromRef.current = current
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value])

  // Screen readers get the final value only, not every in-between number.
  return (
    <>
      <span aria-hidden="true">{format(value === null || value === undefined ? value : shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}
