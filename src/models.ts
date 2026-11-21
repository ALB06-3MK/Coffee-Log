import { z } from 'zod'
import {
  backupVersion,
  brewMethods,
  brewModes,
  coffee,
  flavorGroups,
  locales,
  quickFreshnessLevels,
  roastLevels,
  themes,
} from './config'

export type RoastLevel = (typeof roastLevels)[number]
export type QuickFreshness = (typeof quickFreshnessLevels)[number]
export type Freshness = QuickFreshness | 'veryFresh'
export type BrewMethod = (typeof brewMethods)[number]
export type BrewMode = (typeof brewModes)[number]
export type FlavorCategory = (typeof flavorGroups)[number]['category']
export type FlavorTag = (typeof flavorGroups)[number]['tags'][number]
export type Locale = (typeof locales)[number]
export type Theme = (typeof themes)[number]

const requiredText = z.string().trim().min(1)
const tags = z.array(z.enum(flavorGroups.flatMap<FlavorTag>((group) => group.tags)))
  .refine((values) => new Set(values).size === values.length)
const entity = {
  id: requiredText,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
}

const freshness = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('quick'), level: z.enum(quickFreshnessLevels) }),
  z.object({ kind: z.literal('precise'), roastedOn: z.iso.date() }),
])

export const beanSchema = z.object({
  ...entity,
  name: requiredText,
  origin: requiredText,
  region: requiredText,
  variety: requiredText,
  process: requiredText,
  roast: z.enum(roastLevels),
  body: z.string().optional(),
  roaster: z.string().optional(),
  bagTags: tags,
  photo: z.string().regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/).optional(),
  freshness,
})

export const grinderSchema = z.object({
  ...entity,
  name: requiredText,
  defaultSetting: z.string().trim(),
})

const { bounds } = coffee
const brewFields = {
  id: requiredText,
  brewedAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  beanId: requiredText,
  grinderId: requiredText,
  grindSetting: requiredText,
  doseG: z.number().positive().max(bounds.doseMaxG),
  temperatureC: z.number().positive().max(bounds.temperatureMaxC),
  timeSec: z.number().int().positive().max(bounds.timeMaxSec),
  flavors: tags,
  notes: z.string(),
  rating: z.number().int().min(1).max(5).optional(),
}

export const brewSchema = z.discriminatedUnion('method', [
  z.object({
    ...brewFields,
    method: z.literal('v60'),
    mode: z.enum(brewModes),
    hotWaterMl: z.number().int().positive().max(bounds.waterMaxMl),
    iceG: z.number().int().nonnegative().max(bounds.waterMaxMl),
    poursMl: z.array(z.number().int().positive()).min(coffee.v60.minPours).max(coffee.v60.maxPours),
  }).refine((brew) => brew.poursMl.reduce((sum, amount) => sum + amount, 0) === brew.hotWaterMl, {
    path: ['poursMl'],
  }).refine((brew) => brew.mode === 'hot' ? brew.iceG === 0 : brew.iceG > 0, {
    path: ['iceG'],
  }),
  z.object({
    ...brewFields,
    method: z.literal('espresso'),
    yieldG: z.number().positive().max(bounds.yieldMaxG),
    manualYield: z.boolean(),
  }),
])

export const preferencesSchema = z.object({
  id: z.literal('app'),
  locale: z.enum(locales),
  theme: z.enum(themes),
})

export const backupSchema = z.object({
  version: z.literal(backupVersion),
  exportedAt: z.iso.datetime(),
  beans: z.array(beanSchema),
  grinders: z.array(grinderSchema),
  brews: z.array(brewSchema),
  preferences: preferencesSchema,
})

export type Bean = z.infer<typeof beanSchema>
export type Grinder = z.infer<typeof grinderSchema>
export type Brew = z.infer<typeof brewSchema>
export type Preferences = z.infer<typeof preferencesSchema>
export type Backup = z.infer<typeof backupSchema>
