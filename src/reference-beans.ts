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

function searchText(text: string) {
  return text.normalize('NFKD').toLowerCase().replace(/[\p{M}ـ]/gu, '').trim().replace(/\s+/g, ' ')
}

export function referenceSuggestions(references: readonly ReferenceBean[], field: ReferenceField, input: string) {
  const query = searchText(input)
  if (!query) return []
  const prefixes: ReferenceBean[] = []
  const matches: ReferenceBean[] = []
  for (const bean of references) {
    const name = searchText(bean[field])
    if (name.startsWith(query)) prefixes.push(bean)
    else if (name.includes(query)) matches.push(bean)
  }
  return [...prefixes, ...matches].slice(0, 6)
}

export async function loadReferenceBeans(signal: AbortSignal): Promise<ReferenceBean[]> {
  const response = await fetch(import.meta.env.BASE_URL + 'reference-beans.json', { signal })
  if (!response.ok) return []
  const parsed = referenceBeansSchema.safeParse(await response.json())
  return parsed.success ? parsed.data : []
}
