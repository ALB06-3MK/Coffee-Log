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
} as const

type Route =
  | { page: 'history' | 'beans' | 'grinders' | 'settings' | 'missing' }
  | { page: 'roasters'; group?: string }
  | { page: 'brew-form'; intent: 'new' }
  | { page: 'brew-form'; intent: 'edit' | 'repeat'; id: string }
  | { page: 'brew-details'; id: string }
  | { page: 'bean-form' | 'grinder-form'; id?: string; next?: 'brew'; source?: string }

function parseRoute(hash: string): Route {
  if (!hash || hash === paths.history) return { page: 'history' }
  const [path, query] = hash.split('?')
  const params = new URLSearchParams(query)
  if (path === paths.roasters) return { page: 'roasters', group: params.get('group') ?? undefined }
  if (path === paths.addBean && params.has('source')) return { page: 'bean-form', source: params.get('source')! }
  if (hash === paths.beans) return { page: 'beans' }
  if (hash === paths.grinders) return { page: 'grinders' }
  if (hash === paths.settings) return { page: 'settings' }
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
    case 'bean-form': return 'beans'
    case 'grinder-form': return 'grinders'
    case 'brew-form': return route.intent === 'edit' ? 'history' : 'newBrew'
    case 'brew-details': return 'history'
    default: return route.page
  }
}
