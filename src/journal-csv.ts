import type { Backup } from './models'

export function csvCell(value: string | number | undefined) {
  let text = String(value ?? '')
  if (typeof value === 'string' && /^\s*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}

export function journalCsv({ beans, grinders, brews }: Pick<Backup, 'beans' | 'grinders' | 'brews'>) {
  const beanNames = new Map(beans.map(row => [row.id, row.name]))
  const grinderNames = new Map(grinders.map(row => [row.id, row.name]))
  const rows = brews.map(b => [
    b.id, b.brewedAt, beanNames.get(b.beanId), b.method, grinderNames.get(b.grinderId), b.grindSetting,
    b.doseG, b.temperatureC, b.timeSec, b.method === 'espresso' ? b.yieldG : undefined,
    ...(b.method === 'v60' ? [b.mode, b.hotWaterMl, b.iceG, b.poursMl.join('|')] : ['', '', '', '']),
    b.rating, b.flavors.join('|'), b.notes,
  ])
  const header = ['id','brewedAt','bean','method','grinder','grindSetting','doseG','temperatureC','timeSec',
    'yieldG','mode','hotWaterMl','iceG','poursMl','rating','flavors','notes']
  return '\uFEFF' + [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}
