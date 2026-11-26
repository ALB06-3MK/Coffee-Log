import { expect, it } from 'vitest'
import { csvCell, journalCsv } from './journal-csv'

it('protects spreadsheet cells while preserving Arabic, commas, quotes and newlines', () => {
  expect(csvCell('بن، "كرز"\nورد')).toBe('"بن، ""كرز""\nورد"')
  expect(csvCell(' =SUM(A1)')).toBe('"\' =SUM(A1)"')
  expect(csvCell(20)).toBe('"20"')
  expect(journalCsv({ brews: [], beans: [], grinders: [] })).toMatch(/^\uFEFF"id","brewedAt".*"notes"\r\n$/)
})
