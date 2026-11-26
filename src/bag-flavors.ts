import { flavorGroups } from './config'
import { translations } from './i18n'
import type { FlavorTag } from './models'
import { searchText } from './reference-beans'

const aliases: Partial<Record<FlavorTag, string[]>> = {
  fruitNote: ['فاكهي', 'فواكه', 'فواكة', 'فواكه حلوة'],
  berry: ['توتية', 'توتي', 'توتيا', 'توتيات', 'berries'],
  flowers: ['زهري', 'زهرية', 'زهريات', 'أزهار', 'flowers'],
  spiced: ['بهارات', 'بهار', 'spice', 'spices'],
  chocolate: ['شوكولات', 'شوكولا', 'شوكولاته', 'شوكلاته', 'شوكلت'],
  caramel: ['كرامل', 'كاراميل'], wafer: ['وايفر', 'بسكويت ويفر'],
  nuts: ['nuts'], rose: ['ورود'], cranberry: ['cranberries'],
  tropical: ['فواكه استوائية', 'tropical fruit'], redFruit: ['فواكة حمراء'],
  driedFruit: ['فواكة مجففة'], blueberry: ['blueberries'], strawberry: ['strawberries'],
  coconut: ['جوز هند'], mango: ['مانغا', 'مانجو'], mandarin: ['ماندرين'],
  lavender: ['خزامى'], hibiscus: ['كركدية'], jasmine: ['ياسمين'],
  cinnamon: ['دارسين'], cardamom: ['هال'], teaLike: ['شاي', 'tea'],
}

function words(text: string) {
  return (searchText(text).match(/[\p{L}]+/gu) ?? []).map(word => word.replace(/^وال|^ال/u, ''))
}

const phrases = new Map<string, FlavorTag>()
let maxWords = 1
const ar = translations('ar')
const en = translations('en')
for (const { tags } of flavorGroups) {
  for (const tag of tags) {
    for (const label of [ar(tag), en(tag), ...(aliases[tag] ?? [])]) {
      const tokens = words(label)
      phrases.set(tokens.join(' '), tag)
      maxWords = Math.max(maxWords, tokens.length)
    }
  }
}

export function bagFlavors(notes: readonly string[] = []): FlavorTag[] {
  const found = new Set<FlavorTag>()
  for (const note of notes) {
    const tokens = words(note)
    for (let i = 0; i < tokens.length; i++) {
      for (let n = Math.min(maxWords, tokens.length - i); n > 0; n--) {
        const phrase = tokens.slice(i, i + n).join(' ')
        const tag = phrases.get(phrase) ?? phrases.get(phrase.replace(/^و/u, ''))
        if (tag) {
          found.add(tag)
          i += n - 1
          break
        }
      }
    }
  }
  return [...found]
}

export function switchBagFlavors(current: FlavorTag[], prior: readonly string[] | undefined, next: readonly string[] | undefined) {
  const priorTags = bagFlavors(prior)
  const manual = current.filter(tag => !priorTags.includes(tag))
  return [...new Set([...bagFlavors(next), ...manual])]
}
