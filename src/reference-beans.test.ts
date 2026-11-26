import { describe, expect, it } from 'vitest'
import type { ReferenceBean } from './models'
import { referenceBeansSchema } from './models'
import { suggestedTemperature } from './coffee'
import { applyReferenceFacts, parseCatalog, referenceSuggestions, searchText } from './reference-beans'

const beans: ReferenceBean[] = [
  { name: 'Washed Colombia', roaster: 'Example Coffee', origin: 'كولومبيا', sourceUrl: 'https://example.org/first' },
  { name: 'Café de Colombia', roaster: 'مَحْمَصة مثال', origin: 'كولومبيا', sourceUrl: 'https://example.org/second' },
  { name: 'Colombia Natural', roaster: 'Other Coffee', origin: 'كولومبيا', sourceUrl: 'https://example.org/third' },
]

describe('reference beans', () => {
  it('finds only the active field, ranks prefixes first, and accepts case and diacritic variations', () => {
    expect(referenceSuggestions(beans, 'name', ' colombia ').map((bean) => bean.name))
      .toEqual(['Colombia Natural', 'Washed Colombia', 'Café de Colombia'])
    expect(referenceSuggestions(beans, 'name', 'CAFE')).toEqual([beans[1]])
    expect(referenceSuggestions(beans, 'roaster', 'محمصة')).toEqual([beans[1]])
    expect(referenceSuggestions(beans, 'name', 'كولومبيا')).toEqual([])
    expect(referenceSuggestions(beans, 'origin', 'كولو')).toEqual(beans)
    expect(referenceSuggestions(beans, 'origin', '   ')).toEqual([])
  })

  it('clears facts from the previous listing when the next listing omits them', () => {
    const first = { ...beans[0]!, variety: 'Castillo', process: 'washed', roast: 'medium' } as const
    const draft = applyReferenceFacts({ variety: '', process: '', roast: '' }, first, undefined, {})
    expect(draft).toEqual({ variety: 'Castillo', process: 'washed', roast: 'medium' })
    expect(applyReferenceFacts(draft, beans[1]!, first, {})).toEqual({
      variety: '', process: '', roast: '',
    })
  })

  it('preserves manual fact edits and bases the temperature on the final roast', () => {
    const first = { ...beans[0]!, variety: 'Castillo', process: 'washed', roast: 'medium' } as const
    const next = { ...beans[1]!, process: 'natural', roast: 'light' } as const
    const manual = { variety: 'Bourbon', process: 'washed', roast: 'dark' } as const
    const draft = applyReferenceFacts(manual, next, first, { variety: true, roast: true })
    expect(draft).toEqual({ variety: 'Bourbon', process: 'natural', roast: 'dark' })
    expect(draft.roast && suggestedTemperature(draft.roast).value).toBe(88)
  })

  it('keeps saved corrections that differ from the linked listing', () => {
    const first = { ...beans[0]!, roast: 'medium', variety: 'Castillo' } as const
    const next = { ...beans[1]!, roast: 'light' } as const
    const saved = { variety: 'Castillo', process: 'washed', roast: 'dark' } as const
    expect(applyReferenceFacts(saved, next, first, {})).toEqual({
      variety: '', process: 'washed', roast: 'dark',
    })
  })

  it('accepts factual entries without recipes and rejects empty recipes or unsafe source links', () => {
    expect(referenceBeansSchema.safeParse(beans).success).toBe(true)
    expect(referenceBeansSchema.safeParse([{ ...beans[0], recipe: { method: 'v60' } }]).success).toBe(false)
    expect(referenceBeansSchema.safeParse([{ ...beans[0], recipe: { method: 'v60', temperatureC: 92 } }]).success).toBe(true)
    expect(referenceBeansSchema.safeParse([{ ...beans[0], sourceUrl: 'javascript:alert(1)' }]).success).toBe(false)
  })
})

it('normalizes Arabic spelling and keeps valid rows in a partial snapshot', () => {
  expect(searchText('إِثيوبيا ندى زهرة')).toBe(searchText('اثيوبيا ندي زهره'))
  expect(parseCatalog([beans[0], null, { name: 'broken' }])).toEqual([beans[0]])
  expect(parseCatalog({})).toEqual([])
})
