import { referenceBeansSchema } from './models'
import type { ReferenceBean } from './models'

export type ReferenceField = 'name' | 'roaster' | 'origin'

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
