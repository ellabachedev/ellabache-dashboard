import { describe, expect, it } from 'vitest'
import { monthFilters, monthsBetween } from './months.js'

describe('monthsBetween', () => {
  it('lists the months newest first and marks the running month "to date"', () => {
    const months = monthsBetween('2026-10-01', '2026-12-04', '2026-12-04')
    expect(months.map((m) => m.label)).toEqual(['Dec 2026 (to date)', 'Nov 2026', 'Oct 2026'])
    expect(months[0].value).toBe('2026-12-01')
  })

  it('marks a month cut by the chosen dates', () => {
    const months = monthsBetween('2026-10-15', '2026-11-30', '2026-12-04')
    expect(months.map((m) => m.label)).toEqual(['Nov 2026', 'Oct 2026 (to date)'])
  })

  it('crosses a year end', () => {
    expect(monthsBetween('2025-12-01', '2026-01-31', '2026-12-04').map((m) => m.value)).toEqual([
      '2026-01-01',
      '2025-12-01',
    ])
  })
})

describe('monthFilters', () => {
  const filters = { start_date: '2026-01-01', end_date: '2026-12-04', state: ['NSW'] }

  it('narrows the dates to one month and keeps the other filters', () => {
    expect(monthFilters(filters, '2026-10-01')).toEqual({
      ...filters,
      start_date: '2026-10-01',
      end_date: '2026-10-31',
    })
  })

  it('stays inside the chosen dates', () => {
    expect(monthFilters(filters, '2026-12-01').end_date).toBe('2026-12-04')
  })
})
