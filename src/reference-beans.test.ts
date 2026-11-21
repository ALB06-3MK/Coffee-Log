import { describe, expect, it } from 'vitest'
import type { ReferenceBean } from './models'
import { referenceBeansSchema } from './models'
import { referenceSuggestions } from './reference-beans'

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

  it('accepts factual entries without recipes and rejects empty recipes or unsafe source links', () => {
    expect(referenceBeansSchema.safeParse(beans).success).toBe(true)
    expect(referenceBeansSchema.safeParse([{ ...beans[0], recipe: { method: 'v60' } }]).success).toBe(false)
    expect(referenceBeansSchema.safeParse([{ ...beans[0], recipe: { method: 'v60', temperatureC: 92 } }]).success).toBe(true)
    expect(referenceBeansSchema.safeParse([{ ...beans[0], sourceUrl: 'javascript:alert(1)' }]).success).toBe(false)
  })
})
