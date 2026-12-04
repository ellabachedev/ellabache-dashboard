import { toIsoDate } from '../../utils/dates.js'
import { formatMonth } from '../../utils/format.js'

// The calendar months touched by the chosen dates, newest first, e.g.
// [{ value: '2026-12-01', label: 'Dec 2026 (to date)' }, { value: '2026-11-01', label: 'Nov 2026' }, …].
// A month cut by the chosen dates, or still running, is labelled "(to date)" (CLAUDE.md hard rule 7).
export function monthsBetween(startIso, endIso, todayIso = toIsoDate(new Date())) {
  const months = []
  let [year, month] = startIso.split('-').map(Number)
  const [endYear, endMonth] = endIso.split('-').map(Number)
  while (year < endYear || (year === endYear && month <= endMonth)) {
    const first = `${year}-${String(month).padStart(2, '0')}-01`
    const last = toIsoDate(new Date(year, month, 0))
    const partial = startIso > first || endIso < last || last >= todayIso
    months.push({ value: first, label: `${formatMonth(first)}${partial ? ' (to date)' : ''}` })
    month += 1
    if (month > 12) {
      month = 1
      year += 1
    }
  }
  return months.reverse()
}

// The page filters narrowed to one month (and still inside the chosen dates).
export function monthFilters(filters, monthIso) {
  const [year, month] = monthIso.split('-').map(Number)
  const last = toIsoDate(new Date(year, month, 0))
  return {
    ...filters,
    start_date: monthIso > filters.start_date ? monthIso : filters.start_date,
    end_date: last < filters.end_date ? last : filters.end_date,
  }
}
