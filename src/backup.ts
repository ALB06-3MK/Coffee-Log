import { backupSchema } from './models'
import type { Backup } from './models'

function recordIds(records: readonly { id: string }[]) {
  const ids = new Set(records.map((record) => record.id))
  if (ids.size !== records.length) throw new Error('Duplicate IDs in backup')
  return ids
}

function normalizeTimestamp(value: string) {
  return new Date(value).toISOString()
}

function normalizeRecordTimestamps<T extends { createdAt: string; updatedAt: string }>(record: T): T {
  return { ...record, createdAt: normalizeTimestamp(record.createdAt), updatedAt: normalizeTimestamp(record.updatedAt) }
}

export function parseBackup(json: string): Backup {
  const raw: unknown = JSON.parse(json)
  const backup = backupSchema.parse(raw)
  const beanIds = recordIds(backup.beans)
  const grinderIds = recordIds(backup.grinders)
  recordIds(backup.brews)
  if (backup.brews.some((brew) => !beanIds.has(brew.beanId) || !grinderIds.has(brew.grinderId))) {
    throw new Error('Missing bean or grinder in backup')
  }
  return {
    ...backup,
    exportedAt: normalizeTimestamp(backup.exportedAt),
    beans: backup.beans.map(normalizeRecordTimestamps),
    grinders: backup.grinders.map(normalizeRecordTimestamps),
    brews: backup.brews.map((brew) => ({
      ...brew,
      brewedAt: normalizeTimestamp(brew.brewedAt),
      updatedAt: normalizeTimestamp(brew.updatedAt),
    })),
  }
}
