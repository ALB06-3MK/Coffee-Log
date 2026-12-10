import { coffee, dialIn } from './config'
import type { tasteResults } from './config'
import type { BrewMode, Freshness, RoastLevel } from './models'

const millisecondsPerDay = 86_400_000

export function localDate(date = new Date()) {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function calendarDay(value: string) {
  const day = new Date(value + 'T00:00:00Z')
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== value) return undefined
  return day.getTime() / millisecondsPerDay
}

export function roastFreshness(roastedOn: string, today = new Date()): Freshness | undefined {
  const roastDay = calendarDay(roastedOn)
  const currentDay = calendarDay(localDate(today))
  if (roastDay === undefined || currentDay === undefined || currentDay < roastDay) return undefined

  const days = currentDay - roastDay
  const { veryFresh, fresh, medium } = coffee.freshnessDays
  if (days <= veryFresh) return 'veryFresh'
  if (days <= fresh) return 'fresh'
  if (days <= medium) return 'medium'
  return 'old'
}

export function roastWindow(roastedOn: string, method: keyof typeof coffee.peakDays, today = new Date()) {
  const roasted = calendarDay(roastedOn)
  const current = calendarDay(localDate(today))
  if (roasted === undefined || current === undefined || roasted > current) return undefined
  const days = current - roasted
  const [start, end] = coffee.peakDays[method]
  if (days < start) return 'resting'
  if (days <= end) return 'peak'
  return 'fading'
}

export function suggestedTemperature(roast: RoastLevel) {
  const [min, max] = coffee.temperatures[roast]
  return { min, max, value: Math.round((min + max) / 2) }
}

export function espressoYield(doseG: number) {
  return Number((doseG * coffee.espresso.yieldPerGram).toFixed(coffee.ratioDecimals))
}

export function updateEspressoDose(dose: string, currentYield: string, manual: boolean) {
  if (manual) return currentYield
  const doseG = Number(dose)
  return Number.isFinite(doseG) && doseG > 0 ? String(espressoYield(doseG)) : ''
}

export function espressoTimeWarning(seconds: number) {
  const [min, max] = coffee.espresso.warningTime
  return seconds < min || seconds > max
}

export function brewRatio(doseG: number, output: number) {
  if (!Number.isFinite(doseG) || !Number.isFinite(output) || doseG <= 0 || output <= 0) {
    return undefined
  }
  const ratio = output / doseG
  return Number.isFinite(ratio) ? '1:' + Number(ratio.toFixed(coffee.ratioDecimals)) : undefined
}

export function v60WaterTotal(hotWaterMl: number, iceG: number) {
  return hotWaterMl + iceG
}

export function distributePours(hotWaterMl: number, count: number) {
  if (!Number.isInteger(count) || count < coffee.v60.minPours || count > coffee.v60.maxPours) return []
  if (!Number.isSafeInteger(hotWaterMl) || hotWaterMl < count) return Array<string>(count).fill('')
  const base = Math.floor(hotWaterMl / count)
  const remainder = hotWaterMl % count
  return Array.from({ length: count }, (_, index) => String(base + Number(index < remainder)))
}

export type TasteResult = (typeof tasteResults)[number]
export type DialInStep = { change: 'grindFiner' | 'grindCoarser' | 'tempUp' | 'tempDown' | 'moreCoffee' | 'lessCoffee' | 'keepRecipe'; reason?: 'fastExtraction' | 'slowExtraction' | 'highRatio' | 'lowRatio' }

/**
 * Suggests one change for the next brew, then a backup idea. Sour and bitter are about
 * extraction (grind first, temperature second); weak and heavy are about the ratio.
 */
export function dialInAdvice(taste: TasteResult | undefined, brew: {
  method: 'v60' | 'espresso'; mode?: BrewMode; timeSec: number; doseG: number; waterOrYield: number
}): DialInStep[] {
  if (!taste || taste === 'balanced' || taste === 'sweetCup') return taste ? [{ change: 'keepRecipe' }] : []
  const kind = brew.method === 'espresso' ? 'espresso' : brew.mode ?? 'hot'
  const ratio = brew.doseG > 0 ? brew.waterOrYield / brew.doseG : 0
  const fast = brew.timeSec > 0 && brew.timeSec < dialIn.fastSec[kind]
  const slow = brew.timeSec > dialIn.slowSec[kind]
  switch (taste) {
    case 'sour': return [{ change: 'grindFiner', reason: fast ? 'fastExtraction' : undefined }, { change: 'tempUp' }]
    case 'bitter': return [{ change: 'grindCoarser', reason: slow ? 'slowExtraction' : undefined }, { change: 'tempDown' }]
    case 'weak': return [{ change: 'moreCoffee', reason: ratio > dialIn.weakRatio[brew.method] ? 'highRatio' : undefined }, { change: 'grindFiner' }]
    case 'heavy': return [{ change: 'lessCoffee', reason: ratio > 0 && ratio < dialIn.heavyRatio[brew.method] ? 'lowRatio' : undefined }, { change: 'grindCoarser' }]
  }
}

// V60 time is entered as minutes and seconds but stored as total seconds.
export function splitTime(total: string) {
  if (total === '') return { minutes: '', seconds: '' }
  const value = Math.max(0, Math.round(Number(total)) || 0)
  return { minutes: String(Math.floor(value / 60)), seconds: String(value % 60) }
}

export function joinTime(minutes: string, seconds: string) {
  if (minutes === '' && seconds === '') return ''
  return String(Math.max(0, Math.round((Number(minutes) || 0) * 60 + (Number(seconds) || 0))))
}

export function v60Defaults(mode: BrewMode) {
  const { hotWaterMl, iceG, pourCount } = coffee.v60.modes[mode]
  return {
    hotWaterMl,
    iceG,
    poursMl: distributePours(hotWaterMl, pourCount).map(Number),
  }
}
