import { describe, expect, it } from 'vitest'
import { parseBackup } from './backup'
import type { Backup } from './models'

const time = '2026-11-21T10:00:00.000Z'
const example: Backup = {
  version: 1,
  exportedAt: time,
  beans: [{
    id: 'sidamo',
    createdAt: time,
    updatedAt: time,
    name: 'سيدامو',
    origin: 'إثيوبيا',
    region: 'سيداما',
    variety: 'Heirloom',
    process: 'مغسولة',
    roast: 'light',
    freshness: { kind: 'precise', roastedOn: '2026-11-14' },
    bagTags: ['berry'],
    photo: 'data:image/jpeg;base64,Zm9v',
  }],
  grinders: [{
    id: 'c40',
    createdAt: time,
    updatedAt: time,
    name: 'Comandante C40',
    defaultSetting: '23 clicks',
  }],
  brews: [{
    id: 'first',
    brewedAt: time,
    updatedAt: time,
    method: 'espresso',
    beanId: 'sidamo',
    grinderId: 'c40',
    grindSetting: '9 clicks',
    doseG: 18,
    yieldG: 50,
    manualYield: true,
    timeSec: 29,
    temperatureC: 95,
    rating: 5,
    flavors: ['flowers'],
    notes: 'نكهة واضحة',
  }],
  preferences: { id: 'app', locale: 'ar', theme: 'dark' },
}

describe('backup validation', () => {
  it('round-trips local records, photos, preferences, and historical overrides', () => {
    expect(parseBackup(JSON.stringify(example))).toEqual(example)
  })

  it.each(['{', '{"version":1}'])('rejects corrupt or incomplete JSON (%s)', (json) => {
    expect(() => parseBackup(json)).toThrow()
  })

  it('rejects an unknown backup version', () => {
    expect(() => parseBackup(JSON.stringify({ ...example, version: 2 }))).toThrow()
  })

  it('rejects duplicate IDs and missing references', () => {
    expect(() => parseBackup(JSON.stringify({ ...example, beans: [...example.beans, ...example.beans] })))
      .toThrow('Duplicate IDs')
    expect(() => parseBackup(JSON.stringify({ ...example, grinders: [] }))).toThrow('Missing bean or grinder')
  })

  it('rejects invalid photos and pours that do not add up', () => {
    const beans = example.beans.map((bean) => ({ ...bean, photo: 'https://example.com/beans.png' }))
    expect(() => parseBackup(JSON.stringify({ ...example, beans }))).toThrow()

    const brews = example.brews.map((brew) => ({
      ...brew, method: 'v60', mode: 'iced', hotWaterMl: 150, iceG: 150, poursMl: [50, 50],
    }))
    expect(() => parseBackup(JSON.stringify({ ...example, brews }))).toThrow()
  })
})
