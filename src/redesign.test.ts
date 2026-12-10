import { describe, expect, it } from 'vitest'
import { beansOfRoaster, roasterInitial, roasterLabel, startsWithTerm } from './catalog-labels'
import { dialInAdvice, joinTime, splitTime } from './coffee'
import { elapsedSeconds, timeVerdict } from './screens/brew-now'
import { decodeRecipe, draftFromRecipe, encodeRecipe } from './recipe-code'
import { brewSchema } from './models'
import { parseRoute, paths } from './routes'
import { noteVisual, originFlag } from './flavor-icons'
import type { ReferenceBean } from './models'
import { numberRange, withValue } from './wheel-picker'

describe('V60 time in minutes and seconds', () => {
  it('splits stored seconds for display', () => {
    expect(splitTime('165')).toEqual({ minutes: '2', seconds: '45' })
    expect(splitTime('')).toEqual({ minutes: '', seconds: '' })
  })

  it('joins minutes and seconds back into seconds', () => {
    expect(joinTime('2', '')).toBe('120')
    expect(joinTime('3', '5')).toBe('185')
    expect(joinTime('', '')).toBe('')
  })
})

describe('dial-in advice', () => {
  const v60 = { method: 'v60' as const, mode: 'hot' as const, timeSec: 120, doseG: 20, waterOrYield: 300 }
  it('fixes sour by grinding finer first and flags a fast brew', () => {
    expect(dialInAdvice('sour', v60)[0]).toEqual({ change: 'grindFiner', reason: 'fastExtraction' })
  })
  it('fixes bitter by grinding coarser, then cooler water', () => {
    expect(dialInAdvice('bitter', { ...v60, timeSec: 260 }).map((step) => step.change)).toEqual(['grindCoarser', 'tempDown'])
  })
  it('reads light and heavy cups from the ratio', () => {
    expect(dialInAdvice('weak', { ...v60, waterOrYield: 380 })[0]).toEqual({ change: 'moreCoffee', reason: 'highRatio' })
    expect(dialInAdvice('heavy', { ...v60, waterOrYield: 260 })[0]).toEqual({ change: 'lessCoffee', reason: 'lowRatio' })
  })
  it('keeps a balanced recipe and says nothing without a taste', () => {
    expect(dialInAdvice('balanced', v60)).toEqual([{ change: 'keepRecipe' }])
    expect(dialInAdvice(undefined, v60)).toEqual([])
  })
})

describe('brew-now link', () => {
  it('carries safe amounts into the brew form and drops nonsense', () => {
    const route = parseRoute(paths.newBrewWithTime(150, 'iced', 20, 200, [50, 75, 75]))
    expect(route).toMatchObject({ page: 'brew-form', time: 150, method: 'iced', dose: 20, liquid: 200, pours: [50, 75, 75] })
    expect(parseRoute('#/new-brew?time=150&method=hot&dose=-5&liquid=abc')).toMatchObject({ dose: undefined, liquid: undefined })
  })
})

describe('first-letter search', () => {
  it('matches the start of the name or of a word only', () => {
    expect(startsWithTerm('سلوب', 'س')).toBe(true)
    expect(startsWithTerm('محمصة سلوب', 'س')).toBe(true)
    expect(startsWithTerm('بلاك سيب', 'لا')).toBe(false)
    expect(startsWithTerm('Black Knight', 'kn')).toBe(true)
  })
})

describe('shared recipe code', () => {
  const recipe = {
    bean: { name: 'شلشلي', roaster: 'محمصة دبليو', notes: ['توت'] },
    method: 'iced' as const, doseG: 20, waterMl: 200, iceG: 100, temperatureC: 93, timeSec: 180,
  }
  it('survives a round trip and fills a draft with an empty grind', () => {
    const decoded = decodeRecipe(encodeRecipe(recipe)!)
    expect(decoded).toEqual(recipe)
    const draft = draftFromRecipe(decoded!, 'bean', 'grinder', '')
    expect(draft).toMatchObject({ method: 'v60', mode: 'iced', hotWaterMl: 200, iceG: 100, poursMl: [200], grindSetting: '' })
  })
  it('rejects anything that is not a bounded recipe', () => {
    expect(decodeRecipe('https://example.com')).toBeUndefined()
    expect(decodeRecipe('CL1:{broken')).toBeUndefined()
    expect(encodeRecipe({ ...recipe, doseG: -1 })).toBeUndefined()
    expect(encodeRecipe({ ...recipe, bean: { name: 'x'.repeat(200), notes: [] } })).toBeUndefined()
  })
})

describe('starred recipes', () => {
  it('accepts a named star and rejects an empty or very long name', () => {
    const brew = draftFromRecipe({ bean: { name: 'x', notes: [] }, method: 'hot', doseG: 20, waterMl: 300, temperatureC: 93 }, 'b', 'g', '')
    const valid = { ...brew, id: 'id', grindSetting: '18', timeSec: 180 }
    expect(brewSchema.safeParse({ ...valid, favorite: { name: 'الإثيوبي الثقيل' } }).success).toBe(true)
    expect(brewSchema.safeParse({ ...valid, favorite: { name: '  ' } }).success).toBe(false)
    expect(brewSchema.safeParse({ ...valid, favorite: { name: 'x'.repeat(61) } }).success).toBe(false)
    expect(brewSchema.safeParse(valid).success).toBe(true)
  })
})

describe('brew time window', () => {
  it('flags fast, on-target and slow brews per method', () => {
    expect(timeVerdict('iced', 80)).toBe('fast')
    expect(timeVerdict('iced', 120)).toBe('onTarget')
    expect(timeVerdict('iced', 160)).toBe('slow')
    expect(timeVerdict('espresso', 25)).toBe('fast')
    expect(timeVerdict('espresso', 30)).toBe('onTarget')
    expect(timeVerdict('espresso', 38)).toBe('slow')
  })
})

describe('brew timer', () => {
  it('counts from clock time and leaves out paused time', () => {
    expect(elapsedSeconds(1_000, 0, 181_500)).toBe(180)
    expect(elapsedSeconds(1_000, 30_000, 181_500)).toBe(150)
  })
})

describe('wheel values', () => {
  it('builds ranges and keeps an out-of-range saved value', () => {
    expect(numberRange(85, 95)).toHaveLength(11)
    expect(numberRange(10, 11, 0.5)).toEqual([10, 10.5, 11])
    expect(withValue(numberRange(85, 95), 96).at(-1)).toBe(96)
    expect(withValue(numberRange(85, 95), 90)).toHaveLength(11)
  })
})

describe('flavor visuals', () => {
  it('finds a country flag in Arabic or English', () => {
    expect(originFlag('إثيوبيا – منطقة قوجي')).toBe('🇪🇹')
    expect(originFlag('Colombia')).toBe('🇨🇴')
    expect(originFlag('')).toBe('')
  })

  it('gives every note an emoji, falling back to sparkles', () => {
    expect(noteVisual('فراولة').emoji).toBe('🍓')
    expect(noteVisual('شيء غير معروف').emoji).toBe('✨')
  })
})

describe('roaster names', () => {
  const bean = (roaster: string, roasterEn?: string) =>
    ({ name: 'x', roaster, roasterEn, origin: '', sourceUrl: roaster }) as ReferenceBean

  it('prefers the store’s English name and keeps Arabic otherwise', () => {
    expect(roasterLabel(bean('بلاك نايت', 'Black Knight'))).toBe('Black Knight')
    expect(roasterLabel(bean('اش'))).toBe('اش')
  })

  it('finds a roaster’s beans by its Arabic or English name', () => {
    const list = [bean('بلاك نايت', 'Black Knight'), bean('اش')]
    expect(beansOfRoaster(list, 'Black Knight')).toHaveLength(1)
    expect(beansOfRoaster(list, 'بلاك نايت')).toHaveLength(1)
    expect(beansOfRoaster(list, '')).toHaveLength(0)
  })

  it('uses a meaningful initial', () => {
    expect(roasterInitial('الرياض')).toBe('ر')
    expect(roasterInitial('soil')).toBe('S')
  })
})
