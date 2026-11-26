import { espressoYield } from './coffee'
import { brewSchema, type Brew } from './models'

export function recentFirst<T extends { id: string }>(items: readonly T[], recentIds: readonly string[]) {
  const order = new Map([...new Set(recentIds)].map((id, index) => [id, index]))
  return [...items].sort((a, b) => (order.get(a.id) ?? order.size) - (order.get(b.id) ?? order.size))
}

export function quickBrew(source: Brew, changes: Pick<Brew, 'doseG' | 'grindSetting' | 'temperatureC'>, id: string, now: string) {
  const recipe = source.method === 'espresso' && !source.manualYield && changes.doseG !== source.doseG
    ? { ...source, yieldG: espressoYield(changes.doseG) } : source
  return brewSchema.parse({ ...recipe, ...changes, id, brewedAt: now, updatedAt: now,
    notes: '', flavors: [], rating: undefined })
}
