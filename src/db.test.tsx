import 'fake-indexeddb/auto'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { parseBackup } from './backup'
import { db, readJournal, restoreBackup } from './db'
import { translations } from './i18n'
import type { Backup, Brew } from './models'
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
    bagTags: [],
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
