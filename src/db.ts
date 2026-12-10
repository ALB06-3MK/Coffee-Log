import Dexie from 'dexie'
import type { EntityTable } from 'dexie'
import { backupVersion, defaultPreferences } from './config'
import type { Backup, Bean, Brew, Grinder, Preferences } from './models'

export const db = new Dexie('coffee-log') as Dexie & {
  beans: EntityTable<Bean, 'id'>
  grinders: EntityTable<Grinder, 'id'>
  brews: EntityTable<Brew, 'id'>
  preferences: EntityTable<Preferences, 'id'>
}

db.version(1).stores({
  beans: 'id, createdAt',
  grinders: 'id, name',
  brews: 'id, brewedAt, beanId, method, rating',
  preferences: 'id',
})

db.on('populate', async () => {
  await db.preferences.add(defaultPreferences)
})

export async function readJournal() {
  return db.transaction('r', [db.beans, db.grinders, db.brews, db.preferences], async () => {
    const [beans, grinders, brews, preferences] = await Promise.all([
      db.beans.orderBy('createdAt').reverse().toArray(),
      db.grinders.orderBy('name').toArray(),
      db.brews.toArray(),
      db.preferences.get('app'),
    ])
    brews.sort((first, second) => Date.parse(second.brewedAt) - Date.parse(first.brewedAt))
    return { beans, grinders, brews, preferences: preferences ?? defaultPreferences }
  })
}

export async function saveBean(bean: Bean, previous?: Bean) {
  await db.transaction('rw', db.beans, async () => {
    if (previous) {
      const current = await db.beans.get(bean.id)
      if (current?.updatedAt !== previous.updatedAt) throw new Error('Bean changed')
      await db.beans.put(bean)
    } else {
      await db.beans.add(bean)
    }
  })
}

export async function saveGrinder(grinder: Grinder, previous?: Grinder) {
  await db.transaction('rw', db.grinders, async () => {
    if (previous) {
      const current = await db.grinders.get(grinder.id)
      if (current?.updatedAt !== previous.updatedAt) throw new Error('Grinder changed')
      await db.grinders.put(grinder)
    } else {
      await db.grinders.add(grinder)
    }
  })
}

/** Deletes a grinder only when no saved brew refers to it. Returns false when it is in use. */
export async function deleteUnusedGrinder(id: string) {
  return db.transaction('rw', [db.grinders, db.brews], async () => {
    const used = await db.brews.filter((brew) => brew.grinderId === id).count()
    if (used) return false
    await db.grinders.delete(id)
    return true
  })
}

export async function saveBrew(brew: Brew, previous?: Brew) {
  await db.transaction('rw', [db.beans, db.grinders, db.brews], async () => {
    const [bean, grinder] = await Promise.all([
      db.beans.get(brew.beanId),
      db.grinders.get(brew.grinderId),
    ])
    if (!bean || !grinder) throw new Error('Missing bean or grinder')
    if (previous) {
      const current = await db.brews.get(brew.id)
      if (current?.updatedAt !== previous.updatedAt) throw new Error('Brew changed')
      await db.brews.put(brew)
    } else {
      await db.brews.add(brew)
    }
  })
}

/** Stars a brew with a name, or removes the star when favorite is undefined. */
export async function setFavorite(id: string, favorite: Brew['favorite']) {
  await db.transaction('rw', db.brews, async () => {
    const brew = await db.brews.get(id)
    if (!brew) throw new Error('Missing brew')
    const next = { ...brew, updatedAt: new Date().toISOString() }
    if (favorite) next.favorite = favorite
    else delete next.favorite
    await db.brews.put(next)
  })
}

export async function updatePreferences(change: Partial<Omit<Preferences, 'id'>>) {
  await db.transaction('rw', db.preferences, async () => {
    const current = await db.preferences.get('app') ?? defaultPreferences
    await db.preferences.put({ ...current, ...change })
  })
}

export async function exportBackup(): Promise<Backup> {
  const journal = await readJournal()
  return { version: backupVersion, exportedAt: new Date().toISOString(), ...journal }
}

export async function restoreBackup(backup: Backup) {
  await db.transaction('rw', [db.beans, db.grinders, db.brews, db.preferences], async () => {
    await Promise.all([db.beans.clear(), db.grinders.clear(), db.brews.clear()])
    await Promise.all([
      db.beans.bulkAdd(backup.beans),
      db.grinders.bulkAdd(backup.grinders),
      db.brews.bulkAdd(backup.brews),
      db.preferences.put(backup.preferences),
    ])
  })
}
