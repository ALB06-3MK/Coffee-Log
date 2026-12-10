import {
  Bean as BeanIcon, CircleAlert, Clock3, HardDrive, Moon, Plus, Settings, Settings2, Share2, Sun,
} from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { EmptyState, PageHeading } from './components'
import { defaultPreferences } from './config'
import { readJournal, updatePreferences } from './db'
import { translations } from './i18n'
import type { Message, Translate } from './i18n'
import type { Locale, Preferences, ReferenceBean } from './models'
import { watchPwaUpdates } from './pwa-updates'
import { activePage, paths, useRoute } from './routes'


import { BrewDetails, emptyHistoryFilters, HistoryIntro, HistoryScreen } from './screens/history'
import type { HistoryFilters } from './screens/history'


import { importedDraft } from './recipe-code'

import { RashfaMark } from './rashfa-mark'
const BrewForm = lazy(() => import('./screens/brew-form').then(m => ({ default: m.BrewForm })))

const BeanForm = lazy(() => import('./screens/collections').then(m => ({ default: m.BeanForm })))
const BeansScreen = lazy(() => import('./screens/collections').then(m => ({ default: m.BeansScreen })))
const GrinderForm = lazy(() => import('./screens/collections').then(m => ({ default: m.GrinderForm })))
const GrindersScreen = lazy(() => import('./screens/collections').then(m => ({ default: m.GrindersScreen })))

const Roasters = lazy(() => import('./screens/roasters').then(m => ({ default: m.Roasters })))

const SettingsScreen = lazy(() => import('./screens/settings').then(m => ({ default: m.SettingsScreen })))
const TasteGuide = lazy(() => import('./screens/taste-guide').then(m => ({ default: m.TasteGuide })))
const ShareScreen = lazy(() => import('./screens/share').then(m => ({ default: m.ShareScreen })))
const ImportRecipe = lazy(() => import('./screens/import-recipe').then(m => ({ default: m.ImportRecipe })))
const BrewNow = lazy(() => import('./screens/brew-now').then(m => ({ default: m.BrewNow })))

const darkMediaQuery = '(prefers-color-scheme: dark)'
function darkPreference() {
  return window.matchMedia(darkMediaQuery).matches
}
function subscribeToDarkPreference(onChange: () => void) {
  const media = window.matchMedia(darkMediaQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

const navItems = {
  history: { title: 'history', shortTitle: 'historyNav', path: paths.history, icon: Clock3 },
  newBrew: { title: 'newBrew', shortTitle: 'newBrewNav', path: paths.newBrew, icon: Plus },
  beans: { title: 'beans', shortTitle: 'beansNav', path: paths.beans, icon: BeanIcon },
  grinders: { title: 'grinders', shortTitle: 'grinders', path: paths.grinders, icon: Settings2 },
  share: { title: 'share', shortTitle: 'shareNav', path: paths.share, icon: Share2 },
  settings: { title: 'settings', shortTitle: 'settings', path: paths.settings, icon: Settings },
} as const

const desktopOrder = ['history', 'newBrew', 'beans', 'grinders', 'share', 'settings'] as const
const mobileOrder = ['history', 'beans', 'newBrew', 'grinders', 'share', 'settings'] as const

function Brand({ locale, t }: { locale: Locale; t: Translate }) {
  return (
    <a className="wordmark" href={paths.history}>
      <img src={import.meta.env.BASE_URL + 'icon-192.png'} width={46} height={46} alt="" />
      <span>
        <strong>{locale === 'ar' ? <RashfaMark /> : t('appName')}</strong>
        {locale === 'ar' && <span className="wordmark-english" lang="en" dir="ltr">RASHFA</span>}
      </span>
    </a>
  )
}

function Navigation({ active, mobile, t }: {
  active: string
  mobile: boolean
  t: Translate
}) {
  return (
    <nav className={mobile ? 'mobile-nav' : 'sidebar-nav'} aria-label={t('mainNav')}>
      {(mobile ? mobileOrder : desktopOrder).map((key) => {
        const item = navItems[key]
        const Icon = item.icon
        return (
          <a key={key} href={item.path} aria-current={active === key ? 'page' : undefined}
            className={key === 'newBrew' ? 'nav-new-brew' : undefined}>
            <span className="nav-icon"><Icon size={mobile ? 21 : 20} aria-hidden="true" /></span>
            <span>{t(mobile ? item.shortTitle : item.title)}</span>
          </a>
        )
      })}
    </nav>
  )
}

function ThemeToggle({ dark, onToggle, compact, t }: {
  dark: boolean; onToggle: () => void; compact?: boolean; t: Translate
}) {
  const label = t(dark ? 'switchLight' : 'switchDark')
  return (
    <button type="button" className={compact ? 'theme-toggle icon-button' : 'theme-toggle'}
      aria-label={label} title={label} onClick={onToggle}>
      {dark ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
      {!compact && <span>{t(dark ? 'themeLight' : 'themeDark')}</span>}
    </button>
  )
}

export function App() {
  const { route, hash } = useRoute()
  const journal = useLiveQuery(async () => {
    try {
      return await readJournal()
    } catch {
      return null
    }
  }, [])
  const preferences = journal?.preferences ?? defaultPreferences
  const t = translations(preferences.locale)
  const systemDark = useSyncExternalStore(subscribeToDarkPreference, darkPreference)
  const dark = preferences.theme === 'dark' || (preferences.theme === 'system' && systemDark)
  const [filters, setFilters] = useState<HistoryFilters>(emptyHistoryFilters)
  const [status, setStatus] = useState<{ message: Message }>()
  const [updateReady, setUpdateReady] = useState(false)
  const [references, setReferences] = useState<ReferenceBean[]>()
  const needsReferences = route.page === 'bean-form' || route.page === 'brew-form' || route.page === 'roasters' || route.page === 'share'
  const mainRef = useRef<HTMLElement>(null)
  const ready = journal !== undefined

  useEffect(() => watchPwaUpdates(() => setUpdateReady(true)), [])

  useEffect(() => {
    if (!needsReferences || references) return
    const request = new AbortController()
    import('./reference-beans').then(module => module.loadReferenceBeans(request.signal)).then((catalog) => {
      if (!request.signal.aborted) setReferences(catalog)
    }).catch(() => {
      if (!request.signal.aborted) setReferences([])
    })
    return () => request.abort()
  }, [needsReferences, references])

  useEffect(() => {
    document.documentElement.lang = preferences.locale
    document.documentElement.dir = preferences.locale === 'ar' ? 'rtl' : 'ltr'
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111714' : '#ecf0ea')
    document.title = preferences.locale === 'ar' ? 'رشفة | Rashfa' : 'Rashfa'
  }, [preferences.locale, dark])

  useEffect(() => {
    if (!ready) return
    window.scrollTo(0, 0)
  }, [hash, ready])

  useEffect(() => {
    if (!status) return
    const timeout = window.setTimeout(() => setStatus(undefined), 5000)
    return () => window.clearTimeout(timeout)
  }, [status])

  function notify(message: Message) {
    if (message === 'restored') setFilters(emptyHistoryFilters)
    setStatus({ message })
  }

  async function changePreferences(change: Partial<Omit<Preferences, 'id'>>) {
    try {
      await updatePreferences(change)
    } catch {
      notify('saveFailed')
    }
  }

  const toggleTheme = () => void changePreferences({ theme: dark ? 'light' : 'dark' })
  const active = activePage(route)

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link" onClick={(event) => {
        event.preventDefault()
        mainRef.current?.focus()
      }}>{t('skipToContent')}</a>

      <aside className="sidebar">
        <Brand locale={preferences.locale} t={t} />
        <Navigation active={active} mobile={false} t={t} />
        <div className="sidebar-footer">
          <ThemeToggle dark={dark} onToggle={toggleTheme} t={t} />
          <p><HardDrive size={15} aria-hidden="true" />{t('localData')}</p>
        </div>
      </aside>

      <header className="mobile-header">
        <Brand locale={preferences.locale} t={t} />
        <ThemeToggle dark={dark} compact onToggle={toggleTheme} t={t} />
      </header>

      <main className="app-main" ref={mainRef} id="main-content" tabIndex={-1}>
        {updateReady && (
          <div className="panel mb-4 flex flex-wrap items-center justify-between gap-3 p-3">
            <p role="status">{t('updateReady')}</p>
            <button type="button" className="button button-secondary"
              onClick={() => window.location.reload()}>{t('reloadApp')}</button>
          </div>
        )}
        {journal !== null && route.page === 'history' &&
          <div className="page-stack history-page"><HistoryIntro locale={preferences.locale} t={t} /></div>}
        {(journal === undefined || (route.page === 'bean-form' && route.source && !references) || (route.page === 'roasters' && !references)) ? <p role="status" className="loading">{t('loading')}</p> : journal === null ? (
          <>
            <PageHeading title={t('appName')} />
            <EmptyState title={t('storageUnavailable')} description="" icon={<CircleAlert size={30} />}
              action={<button type="button" className="button button-secondary"
                onClick={() => window.location.reload()}>{t('retry')}</button>} />
          </>
        ) : (
          <Suspense fallback={<p role="status" className="loading">{t('loading')}</p>}>
          <div className="screen" key={hash}>
            <JournalScreen route={route} journal={journal} filters={filters} references={references ?? []}
              onFilters={setFilters} onStatus={notify} onPreferences={(change) => void changePreferences(change)} t={t} />
          </div>
          </Suspense>
        )}
      </main>
      <Navigation active={active} mobile t={t} />
      <div role="status" className={status ? 'toast' : 'sr-only'}>{status && t(status.message)}</div>
    </div>
  )
}

function JournalScreen({ route, journal, filters, references, onFilters, onStatus, onPreferences, t }: {
  route: ReturnType<typeof useRoute>['route']
  journal: Awaited<ReturnType<typeof readJournal>>
  filters: HistoryFilters
  references: readonly ReferenceBean[]
  onFilters: (filters: HistoryFilters) => void
  onStatus: (message: Message) => void
  onPreferences: (change: Partial<Omit<Preferences, 'id'>>) => void
  t: Translate
}) {
  const { beans, grinders, brews, preferences } = journal
  const { locale } = preferences
  const missing = () => (
    <div className="page-stack">
      <PageHeading title={t('missingRecord')} />
      <a href={paths.history} className="button button-secondary">{t('backToHistory')}</a>
    </div>
  )

  switch (route.page) {
    case 'history':
      return <HistoryScreen beans={beans} brews={brews} filters={filters} onFilters={onFilters} locale={locale} t={t} />
    case 'roasters':
      return <Roasters references={references} roaster={route.group} t={t} />
    case 'beans':
      return <BeansScreen beans={beans} locale={locale} t={t} />
    case 'bean-form': {
      const bean = beans.find((item) => item.id === route.id)
      if (route.id && !bean) return missing()
      return <BeanForm preset={references.find(item => item.sourceUrl === route.source)} source={bean} references={references} next={route.next === 'brew' ? paths.newBrew : paths.beans}
        onSaved={onStatus} locale={locale} t={t} />
    }
    case 'grinders':
      return <GrindersScreen grinders={grinders} t={t} />
    case 'grinder-form': {
      const grinder = grinders.find((item) => item.id === route.id)
      if (route.id && !grinder) return missing()
      return <GrinderForm source={grinder} next={route.next === 'brew' ? paths.newBrew : paths.grinders}
        onSaved={onStatus} t={t} />
    }
    case 'brew-form': {
      const brew = route.intent === 'new' ? undefined : brews.find((item) => item.id === route.id)
      if (route.intent !== 'new' && !brew) return missing()
      if (!beans.length) {
        return <BrewPrerequisite title={t('noBeansTitle')} description={t('beanBeforeBrew')}
          to={paths.addBeanForBrew} label={t('addBean')} icon={<BeanIcon size={30} />} t={t} />
      }
      if (!grinders.length) {
        return <BrewPrerequisite title={t('noGrindersTitle')} description={t('grinderBeforeBrew')}
          to={paths.addGrinderForBrew} label={t('addGrinder')} icon={<Settings2 size={34} />} t={t} />
      }
      const imported = route.intent === 'new' && route.imported ? importedDraft() : undefined
      return <BrewForm key={imported ? 'imported' : 'form'} source={imported ?? brew} imported={Boolean(imported)} intent={route.intent} beans={beans} grinders={grinders} brews={brews}
        initialTime={route.intent === 'new' ? route.time : undefined}
        initialMethod={route.intent === 'new' ? route.method : undefined}
        initialAmounts={route.intent === 'new' && (route.dose || route.liquid) ? { dose: route.dose, liquid: route.liquid, pours: route.pours, ice: route.ice } : undefined}
        onSaved={onStatus} locale={locale} t={t} />
    }
    case 'brew-details': {
      const brew = brews.find((item) => item.id === route.id)
      if (!brew) return missing()
      return <BrewDetails brew={brew} bean={beans.find((item) => item.id === brew.beanId)}
        grinder={grinders.find((item) => item.id === brew.grinderId)} locale={locale} t={t} />
    }
    case 'settings':
      return <SettingsScreen beans={beans} brews={brews} grinders={grinders} preferences={preferences} onChange={onPreferences} onStatus={onStatus} t={t} />
    case 'taste-guide':
      return <TasteGuide t={t} />
    case 'share':
      return <ShareScreen beans={beans} brews={brews} references={references} locale={locale} t={t} />
    case 'brew-now':
      return <BrewNow t={t} />
    case 'import':
      return <ImportRecipe beans={beans} grinders={grinders} brews={brews} t={t} />
    case 'missing':
      return missing()
  }
}

function BrewPrerequisite({ title, description, label, to, icon, t }: {
  title: string; description: string; label: string; to: string; icon: ReactNode; t: Translate
}) {
  return (
    <div className="page-stack narrow-page">
      <PageHeading title={t('newBrew')} />
      <EmptyState title={title} description={description} icon={icon} action={(
        <a href={to} className="button button-primary"><Plus size={18} aria-hidden="true" />{label}</a>
      )} />
    </div>
  )
}
