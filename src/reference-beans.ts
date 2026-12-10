import { referenceBeansSchema } from './models'
import type { ReferenceBean, RoastLevel } from './models'

export type ReferenceField = 'name' | 'roaster' | 'origin'
export type ReferenceFact = 'variety' | 'process' | 'roast'
type DraftFacts = { variety: string; process: string; roast: RoastLevel | '' }

export function applyReferenceFacts(
  current: DraftFacts,
  next: ReferenceBean,
  previous: ReferenceBean | undefined,
  edited: Readonly<Partial<Record<ReferenceFact, true>>>,
): DraftFacts {
  function value<K extends ReferenceFact>(field: K) {
    const supplied = previous?.[field]
    const differsFromListing = previous && current[field] !== '' && current[field] !== supplied
    if (edited[field] || differsFromListing) return current[field]
    return next[field] ?? (supplied === current[field] ? '' : current[field])
  }
  return { variety: value('variety'), process: value('process'), roast: value('roast') }
}

export function searchText(text: string) {
  return text.normalize('NFKD').toLowerCase().replace(/[\p{M}ـ]/gu, '').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim().replace(/\s+/g, ' ')
}

type Indexed = { bean: ReferenceBean } & Record<ReferenceField, string>
const indexes = new WeakMap<readonly ReferenceBean[], Indexed[]>()
function indexFor(references: readonly ReferenceBean[]) {
  let index = indexes.get(references)
  if (!index) {
    index = references.map(bean => ({
      bean, name: searchText(bean.name), origin: searchText(bean.origin),
      roaster: searchText(bean.roaster + ' ' + (bean.roasterEn ?? '')),
    }))
    indexes.set(references, index)
  }
  return index
}

export function referenceSuggestions(references: readonly ReferenceBean[], field: ReferenceField, input: string) {
  const query = searchText(input)
  if (!query) return []
  const prefixes: ReferenceBean[] = []
  const matches: ReferenceBean[] = []
  for (const item of indexFor(references)) {
    const { bean } = item
    const name = item[field]
    if (name.startsWith(query)) prefixes.push(bean)
    else if (matches.length < 6 && name.includes(' ' + query)) matches.push(bean)
    if (prefixes.length === 6) break
  }
  return [...prefixes, ...matches].slice(0, 6)
}

export async function loadReferenceBeans(signal: AbortSignal): Promise<ReferenceBean[]> {
  const response = await fetch(import.meta.env.BASE_URL + 'reference-beans.json', { signal })
  if (!response.ok) return []
  return parseCatalog(await response.json())
}

export function parseCatalog(raw: unknown): ReferenceBean[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap(row => {
    const result = referenceBeansSchema.element.safeParse(row)
    return result.success ? [result.data] : []
  })
}
