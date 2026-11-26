// Development fixtures only. Consumers choose an isolated browser or output directory.
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import process from 'node:process'

export function fixtures(count = 5000) {
  const timestamp = '2026-01-15T08:00:00.000Z'
  const beans = Array.from({ length: 25 }, (_, i) => ({
    id: 'bean-' + i, name: 'محصول تجريبي ' + i, origin: 'كينيا', region: 'نييري', variety: 'SL28',
    process: 'مغسولة', roast: 'light', freshness: { kind: 'quick', level: 'fresh' }, bagTags: ['berry'],
    createdAt: timestamp, updatedAt: timestamp,
  }))
  const grinder = { id: 'mill', name: 'مطحنة تجريبية', defaultSetting: '8', createdAt: timestamp, updatedAt: timestamp }
  const brews = Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.parse(timestamp) + i * 3600000).toISOString()
    return { id: 'brew-' + i, brewedAt: date, updatedAt: date, method: 'espresso', beanId: beans[i % beans.length].id,
      grinderId: grinder.id, grindSetting: '8', doseG: 18, yieldG: 36, manualYield: false, timeSec: 30, temperatureC: 92,
      flavors: [], notes: '', rating: i % 5 + 1 }
  })
  const catalog = Array.from({ length: count }, (_, i) => ({
    name: 'بن تجريبي ' + i, roaster: 'محمصة ' + (i % 250), origin: 'كينيا', sourceUrl: 'https://example.invalid/' + i,
  }))
  return { backup: { version: 1, exportedAt: timestamp, beans, brews, grinders: [grinder],
    preferences: { id: 'app', locale: 'ar', theme: 'system' } }, catalog }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const dir = process.argv[2]
  if (!dir) throw new Error('Supply a new fixture directory.')
  await mkdir(dir)
  const { backup, catalog } = fixtures()
  await writeFile(join(dir, 'backup.json'), JSON.stringify(backup))
  await writeFile(join(dir, 'reference-beans.json'), JSON.stringify(catalog))
}
