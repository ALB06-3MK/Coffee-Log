import { z } from 'zod'
import { coffee, roastLevels } from './config'
import { beanSchema } from './models'
import type { Bean, Brew } from './models'

/** A recipe carried inside the QR code on a shared card. It comes from outside, so every field is bounded. */
const prefix = 'CL1:'
const text = z.string().trim().max(80)
const amount = z.number().positive().max(5000)

export const sharedRecipeSchema = z.object({
  bean: z.object({
    name: text.min(1),
    roaster: text.optional(),
    origin: text.optional(),
    process: text.optional(),
    roast: z.enum(roastLevels).optional(),
    notes: z.array(text.min(1)).max(8),
  }),
  method: z.enum(['hot', 'iced', 'espresso']),
  doseG: amount,
  waterMl: z.number().int().positive().max(5000).optional(),
  iceG: z.number().int().positive().max(5000).optional(),
  yieldG: amount.optional(),
  temperatureC: z.number().min(50).max(100),
  timeSec: z.number().int().positive().max(3600).optional(),
  poursMl: z.array(z.number().int().positive().max(5000)).min(1).max(coffee.v60.maxPours).optional(),
  grind: text.optional(),
})

export type SharedRecipe = z.infer<typeof sharedRecipeSchema>

/** Returns nothing when the values on the card do not make a complete recipe. */
export function encodeRecipe(recipe: unknown) {
  const parsed = sharedRecipeSchema.safeParse(recipe)
  return parsed.success ? prefix + JSON.stringify(parsed.data) : undefined
}

export function decodeRecipe(code: string): SharedRecipe | undefined {
  if (!code.startsWith(prefix) || code.length > 4000) return undefined
  try {
    const parsed = sharedRecipeSchema.safeParse(JSON.parse(code.slice(prefix.length)))
    return parsed.success ? parsed.data : undefined
  } catch {
    return undefined
  }
}

/** Reads the QR code from a picture the user picked. Nothing leaves the device. */
export async function readRecipeImage(file: Blob) {
  const { default: jsQR } = await import('jsqr')
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return undefined
  // A second, smaller pass often reads photos that fail at full size.
  for (const side of [1800, 1100, 700]) {
    const scale = Math.min(1, side / Math.max(image.width, image.height))
    canvas.width = Math.round(image.width * scale)
    canvas.height = Math.round(image.height * scale)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
    const found = jsQR(pixels.data, pixels.width, pixels.height)
    if (found) {
      const recipe = decodeRecipe(new TextDecoder().decode(new Uint8Array(found.binaryData)))
      if (recipe) return recipe
    }
  }
  return undefined
}

const same = (first = '', second = '') => first.trim().toLocaleLowerCase() === second.trim().toLocaleLowerCase()

export function matchingBean(recipe: SharedRecipe, beans: readonly Bean[]) {
  return beans.find((bean) => same(bean.name, recipe.bean.name) && same(bean.roaster, recipe.bean.roaster))
}

export function beanFromRecipe(recipe: SharedRecipe, id: string, now: string, unknownOrigin: string): Bean {
  return beanSchema.parse({
    id, createdAt: now, updatedAt: now,
    name: recipe.bean.name,
    roaster: recipe.bean.roaster,
    origin: recipe.bean.origin || unknownOrigin,
    region: '', variety: '',
    process: recipe.bean.process ?? '',
    roast: recipe.bean.roast ?? 'medium',
    bagNotes: recipe.bean.notes,
    bagTags: [],
    freshness: { kind: 'quick', level: 'fresh' },
  })
}

/** An unsaved brew that fills the form. The grind stays empty because every grinder differs. */
export function draftFromRecipe(recipe: SharedRecipe, beanId: string, grinderId: string, notes: string): Brew {
  const now = new Date().toISOString()
  const base = {
    id: '', brewedAt: now, updatedAt: now, beanId, grinderId, grindSetting: '',
    doseG: recipe.doseG, temperatureC: recipe.temperatureC, timeSec: recipe.timeSec ?? 0, flavors: [], notes,
  }
  if (recipe.method === 'espresso') {
    return { ...base, method: 'espresso', yieldG: recipe.yieldG ?? recipe.doseG * 2, manualYield: true }
  }
  const water = recipe.waterMl ?? Math.round(recipe.doseG * 15)
  const pours = recipe.poursMl?.reduce((sum, value) => sum + value, 0) === water ? recipe.poursMl : [water]
  return {
    ...base, method: 'v60', mode: recipe.method, hotWaterMl: water,
    iceG: recipe.method === 'iced' ? recipe.iceG ?? 100 : 0, poursMl: pours,
  }
}

let draft: Brew | undefined
export const setImportedDraft = (brew: Brew) => { draft = brew }
export const importedDraft = () => draft
