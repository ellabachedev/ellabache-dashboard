// Number and date formatting, Australian style. Display only: no metric maths here.

const LOCALE = 'en-AU'

// $2.27M, $242.25K, $9.60K, $102.25 (cents only below $1,000, e.g. average order value)
export function formatMoney(value) {
  if (value === null || value === undefined) return '—'
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `$${(value / 1_000).toFixed(2)}K`
  return value.toLocaleString(LOCALE, { style: 'currency', currency: 'AUD', currencyDisplay: 'narrowSymbol' })
}

// Table money: whole dollars, e.g. $12,345 (CLAUDE.md §7: no cents in tables).
export function formatMoneyWhole(value) {
  if (value === null || value === undefined) return '—'
  return value.toLocaleString(LOCALE, {
    style: 'currency',
    currency: 'AUD',
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 0,
  })
}

// Chart axes: money without decimals, e.g. $50K, $1.2M, $800 (CLAUDE.md §7).
export function formatMoneyAxis(value) {
  return value.toLocaleString(LOCALE, {
    style: 'currency',
    currency: 'AUD',
    notation: 'compact',
    currencyDisplay: 'narrowSymbol',
  })
}

// Chart labels: like formatMoney, but small amounts in whole dollars ($800, not $800.00),
// so labels next to "$1.75K" look consistent.
export function formatMoneyShort(value) {
  if (value === null || value === undefined) return '—'
  if (Math.abs(value) >= 1_000) return formatMoney(value)
  return `$${Math.round(value).toLocaleString(LOCALE)}`
}

// 18,703 (below 100K), 1.9M / 125.4K (above)
export function formatCount(value) {
  if (value === null || value === undefined) return '—'
  if (Math.abs(value) >= 100_000) {
    return value.toLocaleString(LOCALE, { notation: 'compact', maximumFractionDigits: 1 })
  }
  return Math.round(value).toLocaleString(LOCALE)
}

// 6.54 -> "6.5" (averages that need a decimal, e.g. orders per customer)
export function formatDecimal(value, digits = 1) {
  if (value === null || value === undefined) return '—'
  return value.toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

// 1.56 -> "1.6 years"
export function formatYears(value) {
  if (value === null || value === undefined) return '—'
  return `${formatDecimal(value)} ${value === 1 ? 'year' : 'years'}`
}

// Change in points: -2 -> "−2 pts", 3 -> "+3 pts" (scores such as NPS)
export function formatPoints(value, digits = 0) {
  if (value === null || value === undefined) return '—'
  const sign = value > 0 ? '+' : value < 0 ? '−' : ''
  return `${sign}${Math.abs(value).toFixed(digits)} pts`
}

// 0.137 -> "13.7%"
export function formatPercent(ratio, digits = 1) {
  if (ratio === null || ratio === undefined) return '—'
  return `${(ratio * 100).toFixed(digits)}%`
}

// -0.138 -> "−13.8%", 0.05 -> "+5.0%"
export function formatChange(ratio) {
  if (ratio === null || ratio === undefined) return '—'
  const sign = ratio > 0 ? '+' : ratio < 0 ? '−' : ''
  return `${sign}${Math.abs(ratio * 100).toFixed(1)}%`
}

// "2026-11-23" -> "23 Nov 2026"
export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// Fixed three-letter names: the Australian locale mixes "Sept", "June" and "Oct", which looks uneven in tables.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// "2026-10-01" -> "Oct 2026"
export function formatMonth(isoDate) {
  const [year, month] = isoDate.split('-').map(Number)
  return `${MONTHS[month - 1]} ${year}`
}

// Shortest clear range: "1–23 Nov 2026" (same month), "1 Oct – 23 Nov 2026" (same year),
// "1 Dec 2025 – 23 Jan 2026" (different years).
export function formatDateRange(startIso, endIso) {
  const start = formatDate(startIso)
  const end = formatDate(endIso)
  if (startIso === endIso) return end
  if (startIso.slice(0, 7) === endIso.slice(0, 7)) return `${Number(startIso.slice(8, 10))}–${end}`
  const sameYear = startIso.slice(0, 4) === endIso.slice(0, 4)
  return `${sameYear ? start.replace(/ \d{4}$/, '') : start} – ${end}`
}

// ISO timestamp -> "today, 10:21 am" / "yesterday, 4:22 pm" / "24 Nov 2026, 4:22 pm" (viewer's time zone)
export function formatUpdatedTime(isoTimestamp, now = new Date()) {
  const when = new Date(isoTimestamp)
  const time = when.toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' })
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (when.toDateString() === now.toDateString()) return `today, ${time}`
  if (when.toDateString() === yesterday.toDateString()) return `yesterday, ${time}`
  return formatDateTime(isoTimestamp)
}

// ISO timestamp -> "24 Nov 2026, 4:22 pm" in the viewer's time zone
export function formatDateTime(isoTimestamp) {
  return new Date(isoTimestamp).toLocaleString(LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
