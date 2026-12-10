import { useSyncExternalStore } from 'react'

export const paths = {
  history: '#/',
  newBrew: '#/new-brew',
  brew: (id: string) => '#/brew/' + encodeURIComponent(id),
  editBrew: (id: string) => '#/brew/' + encodeURIComponent(id) + '/edit',
  repeatBrew: (id: string) => '#/brew/' + encodeURIComponent(id) + '/repeat',
  beans: '#/beans',
  roasters: '#/roasters',
  roaster: (group: string) => '#/roasters?' + new URLSearchParams({ group }),
  addFromCatalog: (source: string) => '#/beans/new?' + new URLSearchParams({ source }),
  addBean: '#/beans/new',
  addBeanForBrew: '#/beans/new?next=brew',
  editBean: (id: string) => '#/beans/' + encodeURIComponent(id) + '/edit',
  grinders: '#/grinders',
  addGrinder: '#/grinders/new',
  addGrinderForBrew: '#/grinders/new?next=brew',
  editGrinder: (id: string) => '#/grinders/' + encodeURIComponent(id) + '/edit',
  settings: '#/settings',
  tasteGuide: '#/taste-guide',
  share: '#/share',
  brewNow: '#/brew-now',
  importRecipe: '#/import',
  importedBrew: '#/new-brew?from=recipe',
  newBrewWithTime: (seconds: number, method: string, doseG?: number, liquid?: number, pours?: number[], iceG?: number) => '#/new-brew?' + new URLSearchParams({
    time: String(seconds), method,
    ...(doseG ? { dose: String(doseG) } : {}), ...(liquid ? { liquid: String(liquid) } : {}), ...(pours?.length ? { pours: pours.join('-') } : {}), ...(iceG ? { ice: String(iceG) } : {}),
  }),
} as const

type Route =
  | { page: 'history' | 'beans' | 'grinders' | 'settings' | 'missing' | 'taste-guide' | 'share' | 'brew-now' | 'import' }
  | { page: 'roasters'; group?: string }
  | { page: 'brew-form'; intent: 'new'; time?: number; method?: string; imported?: boolean; dose?: number; liquid?: number; pours?: number[]; ice?: number }
  | { page: 'brew-form'; intent: 'edit' | 'repeat'; id: string }
  | { page: 'brew-details'; id: string }
  | { page: 'bean-form' | 'grinder-form'; id?: string; next?: 'brew'; source?: string }

export function parseRoute(hash: string): Route {
  if (!hash || hash === paths.history) return { page: 'history' }
  const [path, query] = hash.split('?')
  const params = new URLSearchParams(query)
  if (path === paths.roasters) return { page: 'roasters', group: params.get('group') ?? undefined }
  if (path === paths.addBean && params.has('source')) return { page: 'bean-form', source: params.get('source')! }
  if (hash === paths.beans) return { page: 'beans' }
  if (hash === paths.grinders) return { page: 'grinders' }
  if (hash === paths.settings) return { page: 'settings' }
  if (hash === paths.tasteGuide) return { page: 'taste-guide' }
  if (hash === paths.share) return { page: 'share' }
  if (hash === paths.brewNow) return { page: 'brew-now' }
  if (hash === paths.importRecipe) return { page: 'import' }
  if (hash === paths.importedBrew) return { page: 'brew-form', intent: 'new', imported: true }
  if (path === paths.newBrew && params.has('time')) {
    const time = Number(params.get('time'))
    // Values from the link are only starting points; the form validates everything before saving.
    const pourList = (text: string | null) => {
      const values = (text ?? '').split('-').map(Number)
      return values.length && values.length <= 8 && values.every((value) => Number.isInteger(value) && value > 0 && value <= 2000) ? values : undefined
    }
    const positive = (key: string, max: number) => {
      const value = Number(params.get(key))
      return Number.isFinite(value) && value > 0 && value <= max ? value : undefined
    }
    return {
      page: 'brew-form', intent: 'new', time: Number.isInteger(time) && time > 0 ? time : undefined, method: params.get('method') ?? undefined,
      dose: positive('dose', 100), liquid: positive('liquid', 2000), pours: pourList(params.get('pours')), ice: positive('ice', 2000),
    }
  }
  if (hash === paths.newBrew) return { page: 'brew-form', intent: 'new' }
  if (hash === paths.addBean) return { page: 'bean-form' }
  if (hash === paths.addBeanForBrew) return { page: 'bean-form', next: 'brew' }
  if (hash === paths.addGrinder) return { page: 'grinder-form' }
  if (hash === paths.addGrinderForBrew) return { page: 'grinder-form', next: 'brew' }

  const match = /^#\/(brew|beans|grinders)\/([^/]+)(?:\/(edit|repeat))?$/.exec(hash)
  if (match?.[2]) {
    let id: string
    try {
      id = decodeURIComponent(match[2])
    } catch {
      return { page: 'missing' }
    }
    const [, recordType, , action] = match
    if (recordType === 'brew') {
      return action === 'edit' || action === 'repeat'
        ? { page: 'brew-form', intent: action, id }
        : { page: 'brew-details', id }
    }
    if (action === 'edit') return { page: recordType === 'beans' ? 'bean-form' : 'grinder-form', id }
  }
  return { page: 'missing' }
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return { hash, route: parseRoute(hash) }
}

export function navigate(href: string) {
  window.location.hash = href
}

export function activePage(route: Route) {
  switch (route.page) {
    case 'bean-form':
    case 'roasters': return 'beans'
    case 'grinder-form': return 'grinders'
    case 'brew-form': return route.intent === 'edit' ? 'history' : 'newBrew'
    case 'brew-details': return 'history'
    case 'taste-guide': return 'beans'
    case 'import': return 'share'
    case 'brew-now': return 'newBrew'
    default: return route.page
  }
}
