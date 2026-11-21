import { describe, expect, it } from 'vitest'
import { publishedRecipe, rankRatedBrews, savedBrewRatio } from './brew-recipe'
import type { Brew, ReferenceBean } from './models'

const savedV60: Brew = {
  id: 'brew',
  beanId: 'bean',
  grinderId: 'grinder',
  brewedAt: '2026-11-20T08:00:00Z',
  updatedAt: '2026-11-20T08:00:00Z',
  grindSetting: '25',
  doseG: 20,
  temperatureC: 93,
  timeSec: 160,
  flavors: [],
  notes: '',
  method: 'v60',
  mode: 'iced',
  hotWaterMl: 150,
  iceG: 150,
  poursMl: [50, 50, 50],
}

const listing: ReferenceBean = {
  name: 'Example coffee',
  roaster: 'Example roaster',
  origin: 'Example origin',
  sourceUrl: 'https://example.com/beans',
}

describe('rankRatedBrews', () => {
  it('keeps the selected bean’s rated brews in rating order, newest first within ties', () => {
    const brews: Brew[] = [
      { ...savedV60, id: 'low', rating: 2, brewedAt: '2026-11-21T08:00:00Z' },
      { ...savedV60, id: 'other-bean', beanId: 'other', rating: 5 },
      { ...savedV60, id: 'older', rating: 5 },
      { ...savedV60, id: 'unrated' },
      { ...savedV60, id: 'newer', rating: 5, brewedAt: '2026-11-20T08:00:00.500Z' },
    ]

    expect(rankRatedBrews(brews, 'bean').map((brew) => brew.id)).toEqual(['newer', 'older', 'low'])
    expect(brews.map((brew) => brew.id)).toEqual(['low', 'other-bean', 'older', 'unrated', 'newer'])
    expect(rankRatedBrews(brews, 'unlisted')).toEqual([])
  })
})

describe('savedBrewRatio', () => {
  it('uses ice in V60 ratios and yield for espresso ratios', () => {
    expect(savedBrewRatio(savedV60)).toBe('1:15')
    expect(savedBrewRatio({ ...savedV60, method: 'espresso', yieldG: 50, manualYield: true })).toBe('1:2.5')
  })
})

describe('publishedRecipe', () => {
  it('requires a known source with positive recipe measurements', () => {
    expect(publishedRecipe([listing], listing.sourceUrl)).toBeUndefined()
    expect(publishedRecipe([{ ...listing, recipe: { method: 'v60' } }], listing.sourceUrl)).toBeUndefined()

    const recipe = { method: 'v60', poursMl: [50, 100, 150] } as const
    const measured = { ...listing, recipe: { ...recipe, poursMl: [...recipe.poursMl] } }
    expect(publishedRecipe([measured], undefined)).toBeUndefined()
    expect(publishedRecipe([measured], 'https://example.com/another-bean')).toBeUndefined()
    expect(publishedRecipe([measured], listing.sourceUrl)).toEqual(recipe)
  })
})
