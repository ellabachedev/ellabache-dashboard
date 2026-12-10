import { Check, ChevronDown, Plus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePresence } from '../hooks/usePresence.js'

// Filter pill (iOS style) that opens a checkbox list. No selection means "all".
// Empty: frosted "+ State". Active: tinted "State: NSW +1" with an × to clear.
// The list springs open and fades out on close (.pop, theme/motion.css). It is drawn at page level
// (a "portal" into <body>) so its frosted blur works: a blur can't see through the frosted filter bar.
export default function MultiSelect({ label, options, selected, onChange }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const boxRef = useRef(null)
  const menuRef = useRef(null)
  const searchRef = useRef(null)
  const menu = usePresence(open)

  // Put the cursor in the search box when the menu opens, without scrolling the page.
  useEffect(() => {
    if (open) searchRef.current?.focus({ preventScroll: true })
  }, [open, menu.mounted])
  // Where to draw the menu: just under the pill, in window coordinates.
  const [place, setPlace] = useState(null)

  // Menu position from the pill's current place on screen. Keeps the 288px-wide menu on screen
  // near the right edge, and no taller than the space below the pill (the list scrolls inside).
  const placeUnderPill = () => {
    const rect = boxRef.current.getBoundingClientRect()
    const top = rect.bottom + 8
    setPlace({
      top,
      left: Math.min(rect.left, window.innerWidth - 288 - 16),
      maxHeight: Math.max(160, window.innerHeight - top - 16),
    })
    return rect
  }

  const openMenu = () => {
    placeUnderPill()
    setOpen(true)
  }

  // Close when clicking outside or pressing Escape.
  useEffect(() => {
    if (!open) return undefined
    const close = (event) => {
      const inside = boxRef.current?.contains(event.target) || menuRef.current?.contains(event.target)
      if (event.key === 'Escape' || (event.type === 'mousedown' && !inside)) setOpen(false)
    }
    // Page scrolled or window resized: the menu follows its pill (4 Dec 2026; it used to close,
    // which also shut it when a click itself nudged the page). It closes only once the pill has
    // left the screen. Scrolling the list inside the menu is ignored.
    const closeNow = (event) => {
      if (menuRef.current?.contains(event.target)) return
      const rect = placeUnderPill()
      if (rect.bottom < 0 || rect.top > window.innerHeight) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    window.addEventListener('scroll', closeNow, true)
    window.addEventListener('resize', closeNow)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
      window.removeEventListener('scroll', closeNow, true)
      window.removeEventListener('resize', closeNow)
    }
  }, [open])

  const toggle = (option) =>
    onChange(selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option])

  const active = selected.length > 0
  const visible = options.filter((option) => option.toLowerCase().includes(search.toLowerCase()))
  const summary = active ? `${selected[0]}${selected.length > 1 ? ` +${selected.length - 1}` : ''}` : null

  return (
    <div ref={boxRef} className="relative">
      {/* Active pill: more room on the left (no + icon there); the × sits in its own small circle on the right */}
      <div className={`pill ${active ? 'is-active' : ''}`}>
        <button
          type="button"
          onClick={() => (open ? setOpen(false) : openMenu())}
          aria-expanded={open}
          aria-label={`${label}: ${summary ?? 'all'}`}
          className={`flex h-7 items-center gap-1.5 rounded-full ${active ? 'pr-2 pl-3.5' : 'px-3'} focus:outline-none focus-visible:outline-2 focus-visible:outline-accent`}
        >
          {!active && <Plus size={13} aria-hidden="true" className="text-subtle" />}
          {/* One text block, so it reads "State: NSW" without a stray space */}
          <span className="max-w-52 truncate">
            {label}
            {active && <span className="font-semibold">: {summary}</span>}
          </span>
          <ChevronDown size={13} aria-hidden="true" className={active ? '' : 'text-subtle'} />
        </button>
        {active && (
          <button
            type="button"
            onClick={() => onChange([])}
            aria-label={`Clear ${label}`}
            className="mr-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,currentColor_10%,transparent)] transition-colors hover:bg-[color-mix(in_srgb,currentColor_20%,transparent)] focus:outline-none focus-visible:outline-2 focus-visible:outline-accent"
          >
            <X size={12} aria-hidden="true" />
          </button>
        )}
      </div>

      {menu.mounted &&
        place &&
        createPortal(
          <div
            ref={menuRef}
            data-state={menu.state}
            style={{ top: place.top, left: place.left, maxHeight: place.maxHeight }}
            className="pop ios-popover fixed z-50 flex w-72 flex-col overflow-hidden"
          >
            <div className="border-b border-line px-3 py-2.5">
              <p className="text-xs font-semibold text-heading">{label}</p>
              {options.length > 8 && (
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Search ${label.toLowerCase()}…`}
                  aria-label={`Search ${label}`}
                  ref={searchRef}
                  className="field mt-2 h-8 w-full px-2.5 text-sm placeholder:text-subtle"
                />
              )}
            </div>
            {/* min-h-0: lets the list shrink to the menu's height and scroll inside it */}
            <ul className="max-h-64 min-h-0 overflow-y-auto p-1.5">
              {visible.map((option) => {
                const checked = selected.includes(option)
                return (
                  <li key={option}>
                    <button
                      type="button"
                      role="menuitemcheckbox"
                      aria-checked={checked}
                      onClick={() => toggle(option)}
                      className="ios-row flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm text-heading transition-colors duration-200 focus:outline-none focus-visible:bg-[var(--eb-popover-row-hover)]"
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked ? 'border-accent bg-accent text-white' : 'border-[var(--eb-input-border)]'
                        }`}
                      >
                        {checked && <Check size={11} strokeWidth={3} />}
                      </span>
                      <span className="truncate">{option}</span>
                    </button>
                  </li>
                )
              })}
              {visible.length === 0 && <li className="px-2 py-2 text-sm text-body">No matches</li>}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  )
}
