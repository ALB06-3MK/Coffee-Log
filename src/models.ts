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
  tasteResults,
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
const sourceUrl = z.url({ protocol: /^https?$/ })
const positiveNumber = z.number().positive()
const referenceRecipe = z.object({
  method: z.enum(brewMethods),
  doseG: positiveNumber.optional(),
  hotWaterMl: positiveNumber.optional(),
  iceG: positiveNumber.optional(),
  yieldG: positiveNumber.optional(),
  temperatureC: positiveNumber.optional(),
  timeSec: positiveNumber.optional(),
  poursMl: z.array(positiveNumber).min(1).max(coffee.v60.maxPours).optional(),
}).refine((recipe) => Object.entries(recipe).some(([field, value]) => field !== 'method' && value !== undefined))

export const referenceBeansSchema = z.array(z.object({
  name: requiredText,
  roaster: requiredText,
  origin: z.string(),
  region: z.string().optional(),
  tastingNotes: z.array(requiredText).optional(),
  body: requiredText.optional(),
  roasterEn: z.string().optional(),
  sources: z.array(z.object({ site: requiredText, url: sourceUrl })).optional(),
  weightsG: z.array(positiveNumber).optional(),
  variety: requiredText.optional(),
  process: requiredText.optional(),
  roast: z.enum(roastLevels).optional(),
  roastedOn: z.iso.date().optional(),
  sourceUrl,
  recipe: referenceRecipe.optional(),
}))

export type ReferenceBean = z.infer<typeof referenceBeansSchema>[number]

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
  // Region, variety and process are optional; older backups always contain text here.
  region: z.string().trim(),
  variety: z.string().trim(),
  process: z.string().trim(),
  roast: z.enum(roastLevels),
  body: z.string().optional(),
  // Tasting notes as printed by the roaster, kept verbatim alongside the matched chips.
  bagNotes: z.array(requiredText).max(24).optional(),
  roaster: z.string().optional(),
  referenceSource: sourceUrl.optional(),
  bagTags: tags,
  photo: z.string().regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/).optional(),
  freshness,
})

export const grinderSchema = z.object({
  ...entity,
  name: requiredText,
  defaultSetting: z.string().trim(),
})

const brewFields = {
  id: requiredText,
  brewedAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  beanId: requiredText,
  grinderId: requiredText,
  grindSetting: requiredText,
  doseG: z.number().positive(),
  temperatureC: z.number().positive(),
  timeSec: z.number().int().positive(),
  flavors: tags,
  notes: z.string(),
  rating: z.number().int().min(1).max(5).optional(),
  // Overall taste of the cup; optional so older v1 backups stay valid.
  taste: z.enum(tasteResults).optional(),
  // A starred recipe with the name the user gave it; optional so older backups stay valid.
  favorite: z.object({ name: z.string().trim().min(1).max(60) }).optional(),
}

export const brewSchema = z.discriminatedUnion('method', [
  z.object({
    ...brewFields,
    method: z.literal('v60'),
    mode: z.enum(brewModes),
    hotWaterMl: z.number().int().positive(),
    iceG: z.number().int().nonnegative(),
    poursMl: z.array(z.number().int().positive()).min(coffee.v60.minPours).max(coffee.v60.maxPours),
  }).refine((brew) => brew.poursMl.reduce((sum, amount) => sum + amount, 0) === brew.hotWaterMl, {
    path: ['poursMl'],
  }).refine((brew) => brew.mode === 'hot' ? brew.iceG === 0 : brew.iceG > 0, {
    path: ['iceG'],
  }),
  z.object({
    ...brewFields,
    method: z.literal('espresso'),
    yieldG: z.number().positive(),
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
