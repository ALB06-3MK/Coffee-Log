import { backupSchema } from './models'
import type { Backup } from './models'

function recordIds(records: readonly { id: string }[]) {
  const ids = new Set(records.map((record) => record.id))
  if (ids.size !== records.length) throw new Error('Duplicate IDs in backup')
  return ids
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
  return backup
}
