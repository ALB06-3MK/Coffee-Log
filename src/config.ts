export const roastLevels = ['light', 'medium', 'dark'] as const
export const quickFreshnessLevels = ['fresh', 'medium', 'old'] as const
export const brewMethods = ['v60', 'espresso'] as const
export const brewModes = ['hot', 'iced'] as const
export const locales = ['ar', 'en'] as const
export const themes = ['system', 'light', 'dark'] as const
export const ratings = [1, 2, 3, 4, 5] as const

export const coffee = {
  peakDays: { filter: [4, 28], espresso: [8, 35] },
  freshnessDays: { veryFresh: 7, fresh: 30, medium: 60 },
  temperatures: { light: [93, 96], medium: [90, 93], dark: [85, 90] },
  v60: {
    doseG: 20,
    minPours: 1,
    maxPours: 8,
    modes: {
      hot: { hotWaterMl: 300, iceG: 0, pourCount: 4 },
      iced: { hotWaterMl: 150, iceG: 150, pourCount: 3 },
    },
  },
  espresso: { doseG: 18, yieldPerGram: 2, warningTime: [27, 35] },
  ratioDecimals: 2,
} as const

export const seedGrinders = [
  { id: 'baratza-encore', name: 'Baratza Encore' },
  { id: 'comandante-c40', name: 'Comandante C40' },
  { id: 'timemore-c3', name: 'Timemore Chestnut C3' },
  { id: '1zpresso-jx', name: '1Zpresso JX' },
] as const

export const flavorGroups = [
  { category: 'fruity', tags: ['fruitNote', 'cherry', 'peach', 'apricot', 'plum', 'strawberry', 'blueberry', 'raspberry', 'blackberry', 'cranberry', 'redFruit', 'apple', 'pear', 'grape', 'raisin', 'orange', 'lemon', 'mandarin', 'grapefruit', 'pineapple', 'mango', 'passionFruit', 'papaya', 'guava', 'kiwi', 'banana', 'melon', 'watermelon', 'pomegranate', 'dateFruit', 'tamarind', 'driedFruit', 'citrus', 'berry', 'stoneFruit', 'tropical'] },
  { category: 'floral', tags: ['lavender', 'chamomile', 'hibiscus', 'amber', 'flowers', 'jasmine', 'rose'] },
  { category: 'sweet', tags: ['wafer', 'vanilla', 'toffee', 'cocoa', 'brownSugar', 'caneSugar', 'maple', 'brownie', 'chocolate', 'caramel', 'honey'] },
  { category: 'nutty', tags: ['walnut', 'coconut', 'cashew', 'pecan', 'pistachio', 'nuts', 'almond', 'hazelnut'] },
  { category: 'spice', tags: ['nutmeg', 'clove', 'spiced', 'cinnamon', 'cardamom'] },
  { category: 'other', tags: ['mint', 'teaLike', 'earthy', 'roasted'] },
] as const

export const bagPhoto = {
  mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  maxFileBytes: 8 * 1024 * 1024,
  maxEdgePx: 960,
  jpegQuality: 0.84,
} as const

export const backupVersion = 1
export const defaultPreferences = { id: 'app', locale: 'ar', theme: 'system' } as const
