import { useEffect, useMemo, useState } from 'react'
import { namedRange } from '../utils/dates.js'
import { filtersFromSearch, searchFromFilters } from '../utils/urlFilters.js'

// "No choices yet" for every list filter of a page, e.g. { state: [], salon: [] }.
const emptyChoices = (names) => Object.fromEntries(names.map((name) => [name, []]))

// The period a page opens on (utils/dates.js namedRange), "Last 30 days" (to yesterday) by default (owner, 9 Dec 2026).
function defaultFilters(names, defaultPreset) {
  const range = namedRange(defaultPreset)
  return { start_date: range.start, end_date: range.end, ...emptyChoices(names) }
}

// A "hook" is a reusable function that keeps state for a component.
// This one holds the filter bar choices and gives functions to change them.
// listNames: the page's list filters (names match the API query parameters exactly), e.g.
// ['state', 'salon']. Each page passes its own, so a Products-only filter never reaches Treatments.
// The choices are mirrored in the page address, so a filtered view can be shared as a link.
// defaultPreset (optional): the period to open on when the address has no dates, e.g. 'ytd'
// (Salons YoY: 1 January to today, like the old Looker page); otherwise 'last-30'.
export function useFilters(listNames, { defaultPreset = 'last-30' } = {}) {
  const key = listNames.join(',')
  // useMemo: keep the same list between renders unless the names change.
  const names = useMemo(() => key.split(',').filter(Boolean), [key])
  const [filters, setFilters] = useState(() =>
    filtersFromSearch(window.location.search, defaultFilters(names, defaultPreset), names),
  )

  // Keep the address bar in step with the filters (replaceState: no extra Back-button entries).
  useEffect(() => {
    // Other settings in the address that are not filters (e.g. Trends' ?channel=salons) are kept
    const kept = new URLSearchParams(window.location.search)
    for (const key of ['start_date', 'end_date', ...names]) kept.delete(key)
    const own = searchFromFilters(filters, names)
    const search = kept.toString() ? `${own}&${kept}` : own
    if (search !== window.location.search) {
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${search}`)
    }
  }, [filters, names])

  const setFilter = (name, value) => setFilters((current) => ({ ...current, [name]: value }))
  const setDateRange = (start, end) =>
    setFilters((current) => ({ ...current, start_date: start, end_date: end }))
  const clearChoices = () => setFilters((current) => ({ ...current, ...emptyChoices(names) }))

  return { filters, setFilter, setDateRange, clearChoices }
}
