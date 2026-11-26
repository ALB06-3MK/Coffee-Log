import { it, expect } from 'vitest'
import { roastWindow } from './coffee'

it('uses inclusive method-specific windows across month boundaries', () => {
  const state = (age: number, method: 'filter' | 'espresso') =>
    roastWindow('2026-01-30', method, new Date(2026, 0, 30 + age, 12))
  expect([3, 4, 28, 29].map(age => state(age, 'filter'))).toEqual(['resting', 'peak', 'peak', 'fading'])
  expect([7, 8, 35, 36].map(age => state(age, 'espresso'))).toEqual(['resting', 'peak', 'peak', 'fading'])
  expect(state(-1, 'filter')).toBeUndefined()
  expect(roastWindow('2026-02-30', 'filter')).toBeUndefined()
})
