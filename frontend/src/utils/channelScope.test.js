import { describe, expect, it } from 'vitest'
import { channelScope, forScope } from './channelScope.js'

describe('channelScope', () => {
  it('no data source filter = both channels', () => {
    expect(channelScope([])).toEqual({
      salons: true,
      online: true,
      label: 'Salons + Shopify (online)',
      text: 'salons and Shopify (online)',
    })
  })

  it('Shopify only', () => {
    expect(channelScope(['Shopify']).label).toBe('Shopify (online)')
  })

  it('either Shortcuts system = salons', () => {
    expect(channelScope(['Shortcuts POS']).label).toBe('Salons')
    expect(channelScope(['Shortcuts Enterprise', 'Shortcuts POS']).text).toBe('salons')
  })

  it('forScope accepts plain values and functions', () => {
    const scope = channelScope(['Shopify'])
    expect(forScope('fixed', scope)).toBe('fixed')
    expect(forScope((s) => s.text, scope)).toBe('Shopify (online)')
  })
})
