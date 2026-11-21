import { brewRatio, v60WaterTotal } from './coffee'
import type { Brew, ReferenceBean } from './models'

export function savedBrewRatio(brew: Brew) {
  const output = brew.method === 'espresso' ? brew.yieldG : v60WaterTotal(brew.hotWaterMl, brew.iceG)
  return brewRatio(brew.doseG, output)
}

export function rankRatedBrews(brews: readonly Brew[], beanId: string) {
  return brews
    .filter((brew): brew is Brew & { rating: number } => brew.beanId === beanId && brew.rating !== undefined)
    .sort((first, second) =>
      second.rating - first.rating
      || Date.parse(second.brewedAt) - Date.parse(first.brewedAt)
      || first.id.localeCompare(second.id),
    )
}

export function publishedRecipe(references: readonly ReferenceBean[], sourceUrl: string | undefined) {
  const recipe = references.find((reference) => reference.sourceUrl === sourceUrl)?.recipe
  if (!recipe) return undefined

  const measurements = [
    recipe.doseG, recipe.hotWaterMl, recipe.iceG, recipe.yieldG, recipe.temperatureC,
    recipe.timeSec, ...(recipe.poursMl ?? []),
  ]
  return measurements.some((value) => value !== undefined && Number.isFinite(value) && value > 0)
    ? recipe
    : undefined
}
