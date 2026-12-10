// Date helpers. Dates are plain "YYYY-MM-DD" strings, the format the API uses.

export function toIsoDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// "2026-12-08" -> a local Date (midnight), never shifted by the time zone.
export function fromIsoDate(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

// First day of the month n months after the month of `iso` (n may be negative), as "YYYY-MM-01".
export function addMonths(iso, n) {
  const date = fromIsoDate(iso)
  return toIsoDate(new Date(date.getFullYear(), date.getMonth() + n, 1))
}

// The weeks of one month for a calendar, Monday first (Australian style). Each week has 7 slots:
// an ISO date, or null for the blank days before the 1st and after the last day.
export function monthWeeks(monthIso) {
  const first = fromIsoDate(monthIso)
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const blanks = (first.getDay() + 6) % 7 // Monday = 0
  const slots = Array.from({ length: blanks }, () => null)
  for (let day = 1; day <= daysInMonth; day += 1) {
    slots.push(toIsoDate(new Date(first.getFullYear(), first.getMonth(), day)))
  }
  while (slots.length % 7) slots.push(null)
  return Array.from({ length: slots.length / 7 }, (_, i) => slots.slice(i * 7, i * 7 + 7))
}

// Quick date choices for the date picker (Shopify-style list), in display order.
export function datePresets(today = new Date()) {
  const y = today.getFullYear()
  const m = today.getMonth()
  const d = today.getDate()
  const fiscalStartYear = m >= 6 ? y : y - 1 // fiscal year starts 1 July
  return [
    { id: 'today', label: 'Today', start: today, end: today },
    { id: 'yesterday', label: 'Yesterday', start: new Date(y, m, d - 1), end: new Date(y, m, d - 1) },
    // "Last N days" end yesterday: today's sales are still syncing, so a part day would look low.
    { id: 'last-7', label: 'Last 7 days', start: new Date(y, m, d - 7), end: new Date(y, m, d - 1) },
    { id: 'last-30', label: 'Last 30 days', start: new Date(y, m, d - 30), end: new Date(y, m, d - 1) },
    { id: 'last-90', label: 'Last 90 days', start: new Date(y, m, d - 90), end: new Date(y, m, d - 1) },
    { id: 'mtd', label: 'Month to date', start: new Date(y, m, 1), end: today },
    { id: 'last-month', label: 'Last month', start: new Date(y, m - 1, 1), end: new Date(y, m, 0) },
    { id: 'last-12-months', label: 'Last 12 months', start: new Date(y, m - 12, 1), end: new Date(y, m, 0) },
    { id: 'ytd', label: 'Year to date', start: new Date(y, 0, 1), end: today },
    { id: 'fytd', label: 'Fiscal year to date', start: new Date(fiscalStartYear, 6, 1), end: today },
    {
      id: 'last-fy',
      label: 'Last fiscal year',
      start: new Date(fiscalStartYear - 1, 6, 1),
      end: new Date(fiscalStartYear, 5, 30),
    },
  ].map((preset) => ({ ...preset, start: toIsoDate(preset.start), end: toIsoDate(preset.end) }))
}

// The quick choice that exactly matches a range, if any (used to label the picker button).
export function presetFor(start, end, today = new Date()) {
  return datePresets(today).find((p) => p.start === start && p.end === end) ?? null
}

// A period a page can open on, by preset id (e.g. 'ytd': the Salons page opens on 1 January to
// today, like the old Looker page). Unknown ids: Last 30 days.
export function namedRange(id, today = new Date()) {
  const presets = datePresets(today)
  return presets.find((p) => p.id === id) ?? presets.find((p) => p.id === 'last-30')
}

// Longest range most pages accept (the API checks the same): one year, counting a leap day.
export const ONE_YEAR_DAYS = 366

// Days from start to end, both included: "2026-11-01" to "2026-11-30" -> 30.
export function daysInRange(startIso, endIso) {
  return Math.round((fromIsoDate(endIso) - fromIsoDate(startIso)) / 86400000) + 1
}
