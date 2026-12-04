import { toIsoDate } from '../../utils/dates.js'

// Period choices (months back from this month). 'since2019' = from January 2019.
export const PERIODS = [
  { value: '12', label: '12 months' },
  { value: '24', label: '24 months' },
  { value: '36', label: '3 years' },
  { value: 'since2019', label: 'Since 2019' },
]
export const DEFAULT_PERIOD = '24'

// Channel values match the API. Labels: one name per channel on every page, "Salons" and
// "Shopify (online)" (owner's choice, 4 Dec 2026).
export const CHANNELS = [
  { value: 'all', label: 'All channels' },
  { value: 'salons', label: 'Salons' },
  { value: 'online', label: 'Shopify (online)' },
]
export const DEFAULT_CHANNEL = 'all'

// First and last month (ISO dates on the 1st) for a period choice. The last month is this month.
export function monthRange(period, today = new Date()) {
  const end = new Date(today.getFullYear(), today.getMonth(), 1)
  const start =
    period === 'since2019' ? new Date(2019, 0, 1) : new Date(end.getFullYear(), end.getMonth() - (Number(period) - 1), 1)
  return { startMonth: toIsoDate(start), endMonth: toIsoDate(end) }
}
