import type { ReferenceBean } from './models'
import { searchText } from './reference-beans'

/** Roasters show their original name: English unless the roaster's own name is Arabic. */
export function roasterLabel(bean: Pick<ReferenceBean, 'roaster' | 'roasterEn'>) {
  return bean.roasterEn?.trim() || bean.roaster
}

export function roasterId(bean: Pick<ReferenceBean, 'roaster'>) {
  return searchText(bean.roaster)
}

export function roasterInitial(label: string) {
  const letter = label.replace(/^(the|al|ال)\s*/i, '').trim().charAt(0)
  return letter.toUpperCase() || '☕'
}

/**
 * True when the whole text or one of its words starts with the typed term, so "س" finds
 * "سلوب" and "محمصة سلوب" but not "بلاك سيب".
 */
export function startsWithTerm(text: string, term: string) {
  if (!term) return true
  const value = searchText(text)
  if (value.startsWith(term)) return true
  return value.split(' ').some((word, index, words) =>
    word.startsWith(term) || (index > 0 && words.slice(index).join(' ').startsWith(term)))
}

export function beansOfRoaster(references: readonly ReferenceBean[], roaster: string) {
  const id = searchText(roaster)
  if (!id) return []
  return references.filter(bean => roasterId(bean) === id || searchText(bean.roasterEn ?? '') === id)
}
