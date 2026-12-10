import { flavorGroups } from './config'
import type { FlavorCategory, FlavorTag } from './models'
import { bagFlavors } from './bag-flavors'
import { searchText } from './reference-beans'

export const flavorEmoji: Record<FlavorTag, string> = {
  fruitNote: '🍑', cherry: '🍒', peach: '🍑', apricot: '🍑', plum: '🫐', strawberry: '🍓', blueberry: '🫐',
  raspberry: '🍓', blackberry: '🫐', cranberry: '🍒', redFruit: '🍒', apple: '🍏', pear: '🍐', grape: '🍇',
  raisin: '🍇', orange: '🍊', lemon: '🍋', mandarin: '🍊', grapefruit: '🍊', pineapple: '🍍', mango: '🥭',
  passionFruit: '🥭', papaya: '🥭', guava: '🍈', kiwi: '🥝', banana: '🍌', melon: '🍈', watermelon: '🍉',
  pomegranate: '🍎', dateFruit: '🌴', tamarind: '🌰', driedFruit: '🍇', citrus: '🍋', berry: '🫐',
  stoneFruit: '🍑', tropical: '🍍',
  lavender: '🪻', chamomile: '🌼', hibiscus: '🌺', amber: '🟠', flowers: '💐', jasmine: '🌸', rose: '🌹',
  wafer: '🧇', vanilla: '🍦', toffee: '🍬', cocoa: '🍫', brownSugar: '🟤', caneSugar: '🍭', maple: '🍁',
  brownie: '🍫', chocolate: '🍫', caramel: '🍮', honey: '🍯',
  walnut: '🌰', coconut: '🥥', cashew: '🥜', pecan: '🌰', pistachio: '🥜', nuts: '🥜', almond: '🌰', hazelnut: '🌰',
  nutmeg: '🌰', clove: '🌿', spiced: '🌶️', cinnamon: '🪵', cardamom: '🌿',
  mint: '🌱', teaLike: '🍵', earthy: '🍂', roasted: '🔥',
}

export const categoryEmoji: Record<FlavorCategory, string> = {
  fruity: '🍓', floral: '🌸', sweet: '🍯', nutty: '🌰', spice: '🌶️', other: '🍃',
}

const tagCategory = new Map<FlavorTag, FlavorCategory>(
  flavorGroups.flatMap(({ category, tags }) => tags.map(tag => [tag, category] as const)),
)

export function flavorCategory(tag: FlavorTag): FlavorCategory {
  return tagCategory.get(tag) ?? 'other'
}

// Notes that match no chip still get a recognisable icon.
const extraNotes: [string, string][] = [
  ['علكه', '🍬'], ['سكر', '🍭'], ['حلو', '🍬'], ['كولا', '🥤'], ['شاي', '🍵'], ['بطيخ', '🍉'],
  ['ليمون', '🍋'], ['زبد', '🧈'], ['كريم', '🥛'], ['حليب', '🥛'], ['خمر', '🍷'], ['نبيذ', '🍷'],
  ['تين', '🍈'], ['كرز', '🍒'], ['فراول', '🍓'], ['شوكول', '🍫'], ['كاكاو', '🍫'], ['توت', '🫐'],
]

export function noteVisual(note: string): { emoji: string; category: FlavorCategory | 'other' } {
  const [tag] = bagFlavors([note])
  if (tag) return { emoji: flavorEmoji[tag], category: flavorCategory(tag) }
  const text = searchText(note)
  const extra = extraNotes.find(([word]) => text.includes(word))
  return { emoji: extra?.[1] ?? '✨', category: 'other' }
}

const flags = ([
  ['اثيوبيا', '🇪🇹'], ['كولومبيا', '🇨🇴'], ['البرازيل', '🇧🇷'], ['كوستاريكا', '🇨🇷'], ['كوستا ريكا', '🇨🇷'],
  ['كينيا', '🇰🇪'], ['السلفادور', '🇸🇻'], ['اندونيسيا', '🇮🇩'], ['غواتيمالا', '🇬🇹'], ['هندوراس', '🇭🇳'],
  ['اليمن', '🇾🇪'], ['رواندا', '🇷🇼'], ['بوروندي', '🇧🇮'], ['بيرو', '🇵🇪'], ['بنما', '🇵🇦'], ['اوغندا', '🇺🇬'],
  ['المكسيك', '🇲🇽'], ['نيكاراغوا', '🇳🇮'], ['بوليفيا', '🇧🇴'], ['الاكوادور', '🇪🇨'], ['تنزانيا', '🇹🇿'],
  ['الهند', '🇮🇳'], ['فيتنام', '🇻🇳'], ['الصين', '🇨🇳'], ['بابوا', '🇵🇬'], ['جامايكا', '🇯🇲'], ['تايلاند', '🇹🇭'],
  ['ethiopia', '🇪🇹'], ['colombia', '🇨🇴'], ['brazil', '🇧🇷'], ['costa rica', '🇨🇷'], ['kenya', '🇰🇪'],
  ['el salvador', '🇸🇻'], ['indonesia', '🇮🇩'], ['guatemala', '🇬🇹'], ['honduras', '🇭🇳'], ['yemen', '🇾🇪'],
  ['rwanda', '🇷🇼'], ['burundi', '🇧🇮'], ['peru', '🇵🇪'], ['panama', '🇵🇦'], ['uganda', '🇺🇬'],
] as const).map(([name, flag]): [string, string] => [searchText(name), flag])

export function originFlag(origin: string | undefined) {
  if (!origin) return ''
  const text = searchText(origin)
  return flags.find(([name]) => text.includes(name))?.[1] ?? ''
}

let flagSupport: boolean | undefined

/** Windows draws flag emoji as two letters, so only show flags where they render as one picture. */
function canShowFlags() {
  if (flagSupport !== undefined) return flagSupport
  try {
    const context = document.createElement('canvas').getContext('2d')
    if (!context) return (flagSupport = false)
    context.font = '32px sans-serif'
    const flag = context.measureText('🇨🇴').width
    const letter = context.measureText('🇨').width
    flagSupport = flag > 0 && flag < letter * 1.5
  } catch {
    flagSupport = false
  }
  return flagSupport
}

export function shownFlag(origin: string | undefined) {
  const flag = originFlag(origin)
  return flag && canShowFlags() ? flag : ''
}
