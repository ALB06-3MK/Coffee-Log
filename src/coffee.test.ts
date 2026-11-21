import { describe, expect, it } from 'vitest'
import {
  brewRatio,
  distributePours,
  espressoTimeWarning,
  espressoYield,
  roastFreshness,
  suggestedTemperature,
  updateEspressoDose,
  v60Defaults,
  v60WaterTotal,
} from './coffee'

describe('precise freshness', () => {
  const today = new Date(2026, 2, 15, 0, 15)

  it.each([
    ['2026-03-15', 'veryFresh'],
    ['2026-03-08', 'veryFresh'],
    ['2026-03-07', 'fresh'],
    ['2026-02-13', 'fresh'],
    ['2026-02-12', 'medium'],
    ['2026-01-14', 'medium'],
    ['2026-01-13', 'old'],
  ])('classifies %s as %s on the local calendar', (date, level) => {
    expect(roastFreshness(date, today)).toBe(level)
  })

  it.each(['2026-03-16', '2026-02-29', '2026-02-30', '2026-3-05', 'invalid'])(
    'rejects a future or impossible date (%s)',
    (date) => expect(roastFreshness(date, today)).toBeUndefined(),
  )

  it('handles leap day across months', () => {
    expect(roastFreshness('2028-02-29', new Date(2028, 2, 1))).toBe('veryFresh')
  })
})

describe('espresso', () => {
  it('starts at 1:2 and follows a changed dose', () => {
    expect(espressoYield(18)).toBe(36)
    expect(updateEspressoDose('17', '36', false)).toBe('34')
    expect(updateEspressoDose('17.4', '36', false)).toBe('34.8')
    expect(updateEspressoDose('', '36', false)).toBe('')
  })

  it('preserves a manual yield, including when the dose is cleared', () => {
    expect(updateEspressoDose('18', '50', true)).toBe('50')
    expect(updateEspressoDose('20', '50', true)).toBe('50')
    expect(updateEspressoDose('', '50', true)).toBe('50')
  })

  it('warns only outside the inclusive timing range', () => {
    expect([26, 27, 35, 36].map(espressoTimeWarning)).toEqual([true, false, false, true])
  })
})

describe('brew ratios and temperatures', () => {
  it('uses effective water or espresso yield as the output, with at most two decimals', () => {
    expect(brewRatio(20, 300)).toBe('1:15')
    expect(brewRatio(18, 36)).toBe('1:2')
    expect(brewRatio(18, 50)).toBe('1:2.78')
    expect(brewRatio(0, 300)).toBeUndefined()
    expect(brewRatio(18, 0)).toBeUndefined()
    expect(brewRatio(18, Infinity)).toBeUndefined()
  })

  it('uses each roast range and its rounded midpoint', () => {
    expect(suggestedTemperature('light')).toEqual({ min: 93, max: 96, value: 95 })
    expect(suggestedTemperature('medium')).toEqual({ min: 90, max: 93, value: 92 })
    expect(suggestedTemperature('dark')).toEqual({ min: 85, max: 90, value: 88 })
  })
})

describe('V60', () => {
  it('keeps the 300 ml total when switching to a 150 ml water / 150 g ice split', () => {
    const hot = v60Defaults('hot')
    const iced = v60Defaults('iced')
    expect(hot).toEqual({ hotWaterMl: 300, iceG: 0, poursMl: [75, 75, 75, 75] })
    expect(iced).toEqual({ hotWaterMl: 150, iceG: 150, poursMl: [50, 50, 50] })
    expect(v60WaterTotal(iced.hotWaterMl, iced.iceG)).toBe(300)
  })

  it('distributes only hot water and allocates extra milliliters to early pours', () => {
    expect(distributePours(151, 3)).toEqual(['51', '50', '50'])
    expect(distributePours(150, 8).map(Number).reduce((sum, value) => sum + value)).toBe(150)
    expect(distributePours(1, 2)).toEqual(['', ''])
    expect(distributePours(150, 9)).toEqual([])
  })
})
