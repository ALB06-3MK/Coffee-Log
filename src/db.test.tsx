import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { quickBrew, recentFirst } from './quick-log'
import { parseBackup } from './backup'
import { db, exportBackup, readJournal, restoreBackup } from './db'
import { translations } from './i18n'
import type { Backup, Bean, Brew, Grinder, Preferences } from './models'
import { emptyHistoryFilters, HistoryScreen } from './screens/history'

const early = '2026-11-21T10:00:00Z'
const late = '2026-11-21T10:00:00.900Z'
const brew: Brew = {
  id: 'earlier',
  brewedAt: early,
  updatedAt: early,
  method: 'espresso',
  beanId: 'sidamo',
  grinderId: 'c40',
  grindSetting: '9 clicks',
  doseG: 18,
  yieldG: 36,
  manualYield: false,
  timeSec: 29,
  temperatureC: 95,
  flavors: [],
  notes: '',
}
const backup: Backup = {
  version: 1,
  exportedAt: early,
  beans: [{
    id: 'sidamo',
    name: 'Sidamo',
    origin: 'Ethiopia',
    region: 'Sidama',
    variety: 'Heirloom',
    process: 'washed',
    roast: 'light',
    freshness: { kind: 'precise', roastedOn: '2026-11-14' },
    bagTags: ['berry'],
    photo: 'data:image/jpeg;base64,Zm9v',
    createdAt: early,
    updatedAt: early,
  }],
  grinders: [{
    id: 'c40',
    name: 'C40',
    defaultSetting: '9 clicks',
    createdAt: early,
    updatedAt: early,
  }],
  brews: [brew, { ...brew, id: 'later', brewedAt: late, updatedAt: late }],
  preferences: { id: 'app', locale: 'en', theme: 'dark' },
}

beforeEach(async () => { await db.open() })
afterEach(async () => { await db.delete() })

describe('backup and brew history', () => {
  it('logs a new espresso with adjusted dose, fresh results and stable manual yield', () => {
    const changes = { doseG: 17, temperatureC: 92, grindSetting: '7' }
    const source = { ...brew, rating: 5, notes: 'old' }
    expect(quickBrew(source, changes, 'new', late)).toMatchObject({
      ...changes, id: 'new', brewedAt: late, yieldG: 34, rating: undefined, notes: '', flavors: [],
    })
    expect(quickBrew({ ...brew, manualYield: true, yieldG: 50 }, changes, 'new', late)).toMatchObject({ yieldG: 50 })
    expect(source).toMatchObject({ id: 'earlier', rating: 5, doseG: 18 })
  })

  it('orders pickers by latest use and keeps unused items in their original order', () => {
    const items = ['a', 'b', 'c', 'd'].map(id => ({ id }))
    expect(recentFirst(items, ['c', 'b', 'c']).map(item => item.id)).toEqual(['c', 'b', 'a', 'd'])
  })

  it('normalizes imported UTC timestamps while keeping roast calendar dates', async () => {
    const normalized = parseBackup(JSON.stringify(backup))
    await restoreBackup(normalized)
    const journal = await readJournal()
    const milliseconds = '2026-11-21T10:00:00.000Z'
    expect(normalized.exportedAt).toBe(milliseconds)
    expect(journal.beans[0]).toMatchObject({
      createdAt: milliseconds, updatedAt: milliseconds,
      freshness: { roastedOn: '2026-11-14' },
    })
    expect(journal.grinders[0]).toMatchObject({ createdAt: milliseconds, updatedAt: milliseconds })
    expect(journal.brews).toMatchObject([
      { id: 'later', brewedAt: late, updatedAt: late },
      { id: 'earlier', brewedAt: milliseconds, updatedAt: milliseconds },
    ])
  })

  it('repeats the latest brew when existing IndexedDB rows have mixed timestamp precision', async () => {
    await restoreBackup(backup)
    const { beans, brews } = await readJournal()
    const html = renderToStaticMarkup(
      <HistoryScreen beans={beans} brews={brews} filters={emptyHistoryFilters} onFilters={() => {}}
        locale="en" t={translations('en')} />,
    )

    expect(brews.map(({ id }) => id)).toEqual(['later', 'earlier'])
    expect(html).toContain('href="#/brew/later/repeat"')
    expect(html).not.toContain('href="#/brew/earlier/repeat"')
  })
})

it('opens a populated v1 journal with a test-only schema upgrade and preserves its data', async () => {
  const legacy = { ...backup, brews: backup.brews.map((item) => ({ ...item, notes: 'Saved recipe' })) }
  await restoreBackup(legacy)
  expect(db.verno).toBe(1)
  db.close()

  const upgraded = new Dexie(db.name)
  upgraded.version(1).stores({
    beans: 'id, createdAt',
    grinders: 'id, name',
    brews: 'id, brewedAt, beanId, method, rating',
    preferences: 'id',
  })
  upgraded.version(2).stores({
    brews: 'id, brewedAt, beanId, method, rating, grinderId',
  }).upgrade((transaction) => (
    transaction.table<Brew, string>('brews').toCollection().modify((item) => {
      item.brewedAt = new Date(item.brewedAt).toISOString()
    })
  ))

  try {
    await upgraded.open()
    expect(upgraded.verno).toBe(2)
    expect(await upgraded.table<Brew, string>('brews').where('grinderId').equals('c40').toArray())
      .toEqual(legacy.brews.map((item) => ({ ...item, brewedAt: new Date(item.brewedAt).toISOString() })))
    expect(await upgraded.table<Bean, string>('beans').toArray()).toEqual(legacy.beans)
    expect(await upgraded.table<Grinder, string>('grinders').toArray()).toEqual(legacy.grinders)
    expect(await upgraded.table<Preferences, string>('preferences').get('app')).toEqual(legacy.preferences)
  } finally {
    upgraded.close()
  }
})

it('opens an independently created v1 database through the current production schema', async () => {
  await db.delete()
  const legacy = new Dexie(db.name)
  legacy.version(1).stores({
    beans: 'id, createdAt', grinders: 'id, name', brews: 'id, brewedAt, beanId, method, rating', preferences: 'id',
  })
  await legacy.open()
  try {
    await legacy.table('beans').bulkAdd(backup.beans)
    await legacy.table('grinders').bulkAdd(backup.grinders)
    await legacy.table('brews').bulkAdd(backup.brews)
    await legacy.table('preferences').add(backup.preferences)
  } finally {
    legacy.close()
  }
  await db.open()
  const restored = await readJournal()
  expect(restored).toEqual({ beans: backup.beans, grinders: backup.grinders,
    brews: [...backup.brews].reverse(), preferences: backup.preferences })
})

it('round trips both methods, optional bean fields, photo, tags and preferences through JSON', async () => {
  const journal = structuredClone(backup)
  Object.assign(journal.beans[0]!, {
    body: 'ممتلئ', roaster: 'محمصة', referenceSource: 'https://example.com/beans/test', bagTags: ['wafer', 'blueberry'],
  })
  Object.assign(journal.brews[0]!, { manualYield: true, yieldG: 49, rating: 5, flavors: ['wafer'], notes: 'قهوة الصباح' })
  journal.brews[1] = { ...brew, id: 'iced', brewedAt: late, method: 'v60', mode: 'iced',
    hotWaterMl: 150, iceG: 150, poursMl: [40, 50, 60] }
  const expected = parseBackup(JSON.stringify(journal))
  await restoreBackup(expected)
  const exported = JSON.stringify(await exportBackup())
  await db.delete()
  await db.open()
  await restoreBackup(parseBackup(exported))
  expect(await readJournal()).toEqual({ beans: expected.beans, grinders: expected.grinders,
    brews: [...expected.brews].reverse(), preferences: expected.preferences })
})
