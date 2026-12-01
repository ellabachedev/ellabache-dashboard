import { useEffect, useMemo, useState } from 'react'
import { datePresets } from '../utils/dates.js'
import { filtersFromSearch, searchFromFilters } from '../utils/urlFilters.js'

// "No choices yet" for every list filter of a page, e.g. { state: [], salon: [] }.
const emptyChoices = (names) => Object.fromEntries(names.map((name) => [name, []]))

function defaultFilters(names) {
  const monthToDate = datePresets()[0]
  return { start_date: monthToDate.start, end_date: monthToDate.end, ...emptyChoices(names) }
}

// A "hook" is a reusable function that keeps state for a component.
// This one holds the filter bar choices and gives functions to change them.
// listNames: the page's list filters (names match the API query parameters exactly), e.g.
// ['state', 'salon']. Each page passes its own, so a Products-only filter never reaches Treatments.
// The choices are mirrored in the page address, so a filtered view can be shared as a link.
export function useFilters(listNames) {
  const key = listNames.join(',')
  // useMemo: keep the same list between renders unless the names change.
  const names = useMemo(() => key.split(',').filter(Boolean), [key])
  const [filters, setFilters] = useState(() =>
    filtersFromSearch(window.location.search, defaultFilters(names), names),
  )

  // Keep the address bar in step with the filters (replaceState: no extra Back-button entries).
  useEffect(() => {
    const search = searchFromFilters(filters, names)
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
