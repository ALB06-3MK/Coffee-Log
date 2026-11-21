import { describe, expect, it } from 'vitest'
import { comparisonPair } from './brew-comparison'
import type { Brew } from './models'

function espresso(id: string): Brew {
  return {
    id,
    beanId: 'bean',
    grinderId: 'grinder',
    grindSetting: '12 clicks',
    brewedAt: '2026-11-01T09:00:00.000Z',
    updatedAt: '2026-11-01T09:00:00.000Z',
    method: 'espresso',
    doseG: 18,
    yieldG: 36,
    manualYield: false,
    temperatureC: 94,
    timeSec: 30,
    flavors: [],
    notes: '',
  }
}

describe('comparisonPair', () => {
  const brews = ['newest', 'middle', 'oldest'].map(espresso)

  it('starts with the first two records in the journal order', () => {
    expect(comparisonPair(brews, '', '')?.map((brew) => brew.id)).toEqual(['newest', 'middle'])
  })

  it('honors two different selections in their chosen columns', () => {
    expect(comparisonPair(brews, 'oldest', 'newest')?.map((brew) => brew.id)).toEqual(['oldest', 'newest'])
  })

  it('replaces a duplicate second selection with another brew', () => {
    expect(comparisonPair(brews, 'middle', 'middle')?.map((brew) => brew.id)).toEqual(['middle', 'newest'])
  })

  it('preserves the surviving selection when the other is missing', () => {
    expect(comparisonPair(brews, 'missing', 'newest')?.map((brew) => brew.id)).toEqual(['middle', 'newest'])
  })

  it('needs two distinct saved brews', () => {
    expect(comparisonPair([], '', '')).toBeUndefined()
    expect(comparisonPair([espresso('only')], '', 'only')).toBeUndefined()
  })
})
