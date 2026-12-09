import { describe, expect, it } from 'vitest'
import { addMonths, datePresets, monthWeeks, namedRange, presetFor } from './dates.js'

const TODAY = new Date(2026, 11, 8) // Tue 8 Dec 2026

describe('date picker helpers', () => {
  it('lays out a month Monday first', () => {
    const weeks = monthWeeks('2026-12-01') // 1 Dec 2026 is a Tuesday
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
    expect(weeks.at(-1).filter(Boolean).at(-1)).toBe('2026-12-31')
  })

  it('moves months across years', () => {
    expect(addMonths('2026-12-08', 1)).toBe('2027-01-01')
    expect(addMonths('2026-01-31', -1)).toBe('2025-12-01')
  })

  it('builds the quick choices', () => {
    const byId = Object.fromEntries(datePresets(TODAY).map((p) => [p.id, p]))
    // Ends yesterday: today's data is still syncing
    expect(byId['last-30']).toMatchObject({ start: '2026-11-08', end: '2026-12-07' })
    expect(byId['last-month']).toMatchObject({ start: '2026-11-01', end: '2026-11-30' })
    expect(byId['last-fy']).toMatchObject({ start: '2025-07-01', end: '2026-06-30' })
    expect(byId.fytd).toMatchObject({ start: '2026-07-01', end: '2026-12-08' })
  })

  it('names a matching range and falls back to month to date', () => {
    expect(presetFor('2026-01-01', '2026-12-08', TODAY).label).toBe('Year to date')
    expect(presetFor('2026-01-02', '2026-12-08', TODAY)).toBeNull()
    expect(namedRange('nope', TODAY)).toMatchObject({ start: '2026-12-01', end: '2026-12-08' })
  })
})
