import type { Brew } from './models'

export function comparisonPair(brews: readonly Brew[], firstId: string, secondId: string) {
  const preferredSecond = brews.find((brew) => brew.id === secondId)
  const first = brews.find((brew) => brew.id === firstId)
    ?? brews.find((brew) => brew.id !== preferredSecond?.id)
  const second = preferredSecond && preferredSecond.id !== first?.id
    ? preferredSecond
    : brews.find((brew) => brew.id !== first?.id)

  return first && second ? [first, second] as const : undefined
}
