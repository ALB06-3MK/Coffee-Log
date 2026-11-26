import { describe, expect, it } from 'vitest'
import { bagFlavors, switchBagFlavors } from './bag-flavors'

describe('catalog bag flavors', () => {
  it('selects the three listed notes on October Shalshali', () => {
    expect(bagFlavors(['كرز', 'خوخ', 'ياسمين'])).toEqual(['cherry', 'peach', 'jasmine'])
  })
  it('recognizes broad Arabic notes, spelling variants, joined words and English', () => {
    expect(bagFlavors(['توتيا، فاكهية وزهرية، بهارات والوايفر', 'Amber', 'توابل'])).toEqual(
      ['berry', 'fruitNote', 'flowers', 'spiced', 'wafer', 'amber'])
  })
  it('prefers the specific phrase and ignores unrelated words', () => {
    expect(bagFlavors(['جوز الهند والتوت الأزرق', 'وردية', 'جوزة الطيب'])).toEqual(['coconut', 'blueberry', 'nutmeg'])
  })
  it('replaces listing selections and retains additional manual picks', () => {
    expect(switchBagFlavors(['berry', 'rose'], ['توت'], ['خوخ'])).toEqual(['peach', 'rose'])
    expect(switchBagFlavors(['berry'], ['توت'], undefined)).toEqual([])
  })
})
