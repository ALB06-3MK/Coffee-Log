import { coffee } from './config'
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

export function v60Defaults(mode: BrewMode) {
  const { hotWaterMl, iceG, pourCount } = coffee.v60.modes[mode]
  return {
    hotWaterMl,
    iceG,
    poursMl: distributePours(hotWaterMl, pourCount).map(Number),
  }
}
