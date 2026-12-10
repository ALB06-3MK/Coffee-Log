import {
  CalendarDays, ChevronDown, Clock3, Coffee, Columns2, Droplets, GlassWater, ListFilter, NotebookPen, Pencil, Plus,
  RotateCcw, Scale, Settings2, Snowflake, Star, Thermometer, Percent,
} from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { comparisonPair } from '../brew-comparison'
import { savedBrewRatio } from '../brew-recipe'
import { localDate } from '../coffee'
import {
  EmptyState, FlavorBadges, GlassIcon, MetaPills, NoteTiles, PageHeading, RatingBadge, Section, SelectField,
} from '../components'
import { brewMethods, ratings, tasteEmoji } from '../config'
import { formatDate, formatTime } from '../i18n'
import type { Message, Translate } from '../i18n'
import type { Bean, Brew, BrewMethod, Grinder, Locale } from '../models'
import { VirtualList } from '../virtual-list'
import { FavoriteRecipes, RenameFavorite, StarButton } from '../favorites'
import { QuickLog } from './quick-log'
import { paths } from '../routes'
import '../brew-comparison.css'

export type HistoryFilters = { beanId: string; method: BrewMethod | ''; rating: number | '' }
export const emptyHistoryFilters: HistoryFilters = { beanId: '', method: '', rating: '' }

function methodLabel(brew: Brew, t: Translate) {
  return brew.method === 'v60' ? t(brew.method) + ' ' + t(brew.mode) : t(brew.method)
}

function ratioFor(brew: Brew) {
  return savedBrewRatio(brew) ?? '—'
}

export function MethodIcon({ brew, size }: { brew: Brew; size?: 'sm' | 'lg' }) {
  if (brew.method === 'espresso') return <GlassIcon tone="honey" size={size}><Coffee size={size === 'lg' ? 26 : 22} /></GlassIcon>
  if (brew.mode === 'iced') return <GlassIcon tone="leaf" size={size}><Snowflake size={size === 'lg' ? 26 : 22} /></GlassIcon>
  return <GlassIcon tone="cherry" size={size}><GlassWater size={size === 'lg' ? 26 : 22} /></GlassIcon>
}

function greeting(hour: number): Message {
  if (hour < 12) return 'greetMorning'
  if (hour < 18) return 'greetAfternoon'
  return 'greetEvening'
}

export function HistoryIntro({ locale, t }: { locale: Locale; t: Translate }) {
  const today = new Date()
  return <>
      <PageHeading title={t('history')} action={(
        <div className="date-display">
          <CalendarDays size={17} aria-hidden="true" />
          <time dateTime={localDate(today)}>{formatDate(today, locale, { weekday: 'long', day: 'numeric', month: 'long' })}</time>
        </div>
      )} />
      <section className="history-hero" aria-labelledby="hero-title">
        <picture>
          <source media="(max-width: 720px)" srcSet={import.meta.env.BASE_URL + 'coffee-hero-mobile.webp'} />
          <img className="hero-image" src={import.meta.env.BASE_URL + 'coffee-hero.jpg'} alt="" fetchPriority="high" />
        </picture>
        <div className="hero-steam" aria-hidden="true"><span /><span /><span /></div>
        <div className="hero-content">
          <p className="hero-greeting">{t(greeting(today.getHours()))}</p>
          <h2 id="hero-title">{t('heroTitle')}</h2>
          <p>{t('heroText')}</p>
          <div className="hero-actions">
            <a href={paths.newBrew} className="button button-hero">
              <Plus size={19} aria-hidden="true" />{t('newBrew')}
            </a>
            <a href={paths.roasters} className="button button-ghost-light">{t('browseRoasters')}</a>
          </div>
        </div>
      </section>
  </>
}

function TodayStrip({ brews, beanNames, t }: { brews: Brew[]; beanNames: ReadonlyMap<string, string>; t: Translate }) {
  if (!brews.length) return null
  const weekAgo = Date.now() - 7 * 864e5
  const thisWeek = brews.filter((brew) => Date.parse(brew.brewedAt) >= weekAgo).length
  const rated = brews.filter((brew) => brew.rating)
  const average = rated.length ? rated.reduce((sum, brew) => sum + (brew.rating ?? 0), 0) / rated.length : undefined
  const counts = new Map<string, number>()
  for (const brew of brews.slice(0, 50)) counts.set(brew.beanId, (counts.get(brew.beanId) ?? 0) + 1)
  const favorite = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0]
  return (
    <dl className="today-strip">
      <div><dt>{t('statWeek')}</dt><dd><bdi dir="ltr">{thisWeek}</bdi> <small>{t('statCups')}</small></dd></div>
      <div><dt>{t('statAverage')}</dt><dd><bdi dir="ltr">{average ? average.toFixed(1) : '—'}</bdi> <small>/ 5</small></dd></div>
      <div><dt>{t('statFavorite')}</dt><dd className="text-base" dir="auto">{favorite ? beanNames.get(favorite) ?? '—' : '—'}</dd></div>
    </dl>
  )
}

export function HistoryScreen({ beans, brews, filters, onFilters, locale, t }: {
  beans: Bean[]
  brews: Brew[]
  filters: HistoryFilters
  onFilters: (filters: HistoryFilters) => void
  locale: Locale
  t: Translate
}) {
  const [compareOpen, setCompareOpen] = useState(false)
  const comparisonId = useId()
  const latestBrew = brews[0]
  const canCompare = brews.length >= 2
  const showComparison = compareOpen && canCompare
  const beanNames = new Map(beans.map((bean) => [bean.id, bean.name]))
  const beanId = beanNames.has(filters.beanId) ? filters.beanId : ''
  const filtered = brews.filter((brew) =>
    (!beanId || beanId === brew.beanId)
    && (!filters.method || filters.method === brew.method)
    && (!filters.rating || filters.rating === brew.rating),
  )
  const hasFilters = Boolean(beanId || filters.method || filters.rating)

  return (
    <div className="page-stack history-page">
      <TodayStrip brews={brews} beanNames={beanNames} t={t} />
      <a className="brew-now-banner" href={paths.brewNow}>
        <span className="brew-now-pulse" aria-hidden="true"><Clock3 size={22} /></span>
        <span className="flex-1"><strong>{t('brewNow')}</strong><small className="block">{t('brewNowHint')}</small></span>
      </a>
      <FavoriteRecipes brews={brews} beans={beans} t={t} />
      <div className="history-shortcuts">
        {latestBrew ? (
          <a className="button button-secondary" href={paths.repeatBrew(latestBrew.id)}>
            <RotateCcw size={17} aria-hidden="true" />{t('repeatLastBrew')}
          </a>
        ) : (
          <button type="button" className="button button-secondary" disabled>
            <RotateCcw size={17} aria-hidden="true" />{t('repeatLastBrew')}
          </button>
        )}
        <button type="button" className="button button-secondary" disabled={!canCompare} aria-expanded={showComparison}
          aria-controls={comparisonId} onClick={() => setCompareOpen((open) => !open)}>
          <Columns2 size={17} aria-hidden="true" />{t('compareBrews')}
        </button>
      </div>
      <div id={comparisonId} hidden={!showComparison}>
        {showComparison && <BrewComparison brews={brews} beanNames={beanNames} t={t} />}
      </div>

      <section className="history-list" aria-labelledby="brew-log-title">
        <div className="history-list-heading">
          <h2 id="brew-log-title">{t('recentBrews')}</h2>
          {hasFilters && (
            <button type="button" className="button button-quiet" onClick={() => onFilters(emptyHistoryFilters)}>
              {t('clearFilters')}
            </button>
          )}
        </div>
        <div className="history-filters">
          <SelectField label={t('filterBean')} value={beanId}
            onChange={(event) => onFilters({ ...filters, beanId: event.target.value })}>
            <option value="">{t('allBeans')}</option>
            {beans.map((bean) => <option key={bean.id} value={bean.id}>{bean.name}</option>)}
          </SelectField>
          <SelectField label={t('filterMethod')} value={filters.method}
            onChange={(event) => onFilters({ ...filters, method: event.target.value as HistoryFilters['method'] })}>
            <option value="">{t('allMethods')}</option>
            {brewMethods.map((method) => <option key={method} value={method}>{t(method)}</option>)}
          </SelectField>
          <SelectField label={t('filterRating')} value={filters.rating}
            onChange={(event) => onFilters({ ...filters, rating: Number(event.target.value) || '' })}>
            <option value="">{t('allRatings')}</option>
            {[...ratings].reverse().map((score) => (
              <option key={score} value={score}>{score} / {ratings.length}</option>
            ))}
          </SelectField>
        </div>

        {filtered.length ? (
          <VirtualList items={filtered} id={brew => brew.id} label={t('recentBrews')} estimate={180} className="brew-list"
            render={brew => <div className="brew-entry">
                <a className="panel brew-card" href={paths.brew(brew.id)}>
                  <MethodIcon brew={brew} size="lg" />
                  <div className="brew-card-content">
                    <h3 dir="auto">{brew.favorite?.name ?? beanNames.get(brew.beanId) ?? t('missingRecord')}</h3>
                    <MetaPills items={[methodLabel(brew, t),
                      <time key="d" dateTime={brew.brewedAt}>{formatDate(brew.brewedAt, locale)}</time>]} />
                    {!!brew.flavors.length && <FlavorBadges tags={brew.flavors.slice(0, 3)} t={t} />}
                  </div>
                  <div className="brew-card-meta">
                    {brew.rating && <RatingBadge rating={brew.rating} t={t} />}
                    <bdi dir="ltr" className="brew-card-ratio">{ratioFor(brew)}</bdi>
                  </div>
                </a>
                <div className="brew-entry-actions">
                  <StarButton brew={brew} bean={beans.find((bean) => bean.id === brew.beanId)} t={t} />
                  <QuickLog key={brew.updatedAt} brew={brew} t={t} />
                </div>
            </div>} />
        ) : (
          <EmptyState title={t(hasFilters ? 'noMatchesTitle' : 'noBrewsTitle')}
            description={t(hasFilters ? 'noMatchesText' : 'noBrewsText')}
            icon={hasFilters ? <ListFilter size={29} /> : <NotebookPen size={30} />}
            action={!hasFilters && !beans.length && (
              <a href={paths.addBean} className="button button-secondary">
                <Plus size={17} aria-hidden="true" />{t('addBean')}
              </a>
            )} />
        )}
      </section>
    </div>
  )
}

function Metric({ icon, tone, label, children }: { icon: ReactNode; tone: string; label: string; children: ReactNode }) {
  return (
    <div>
      <GlassIcon tone={tone}>{icon}</GlassIcon>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function UnitValue({ value, unit }: { value: string | number; unit?: string }) {
  return <bdi dir="ltr">{value}{unit && ' ' + unit}</bdi>
}

type ComparisonRow = {
  label: Message
  icon: ReactNode
  tone: string
  show: (brew: Brew) => ReactNode
  amount?: (brew: Brew) => number | undefined
}

function comparisonRows(brews: readonly Brew[], t: Translate): ComparisonRow[] {
  const rows: ComparisonRow[] = [
    ...(brews.some((brew) => brew.taste) ? [{ label: 'cupTaste' as const, icon: <span aria-hidden="true">👅</span>, tone: 'cherry',
      show: (brew: Brew) => brew.taste ? <span className="vs-taste">{tasteEmoji[brew.taste]} {t(brew.taste)}</span> : '—' }] : []),
    { label: 'grindSetting', icon: <Settings2 size={17} />, tone: 'roast', show: (brew) => <bdi>{brew.grindSetting}</bdi> },
    { label: 'dose', icon: <Scale size={17} />, tone: 'roast', amount: (brew) => brew.doseG,
      show: (brew) => <UnitValue value={brew.doseG} unit={t('grams')} /> },
    { label: 'ratio', icon: <Percent size={17} />, tone: 'cherry', show: (brew) => <UnitValue value={ratioFor(brew)} /> },
    { label: 'temp', icon: <Thermometer size={17} />, tone: 'cherry', amount: (brew) => brew.temperatureC,
      show: (brew) => <UnitValue value={brew.temperatureC} unit={t('celsius')} /> },
    { label: 'elapsed', icon: <Clock3 size={17} />, tone: 'plum', amount: (brew) => brew.timeSec,
      show: (brew) => brew.method === 'v60' ? <UnitValue value={formatTime(brew.timeSec)} /> : <UnitValue value={brew.timeSec} unit={t('seconds')} /> },
    { label: 'rating', icon: <Star size={17} />, tone: 'honey', amount: (brew) => brew.rating,
      show: (brew) => brew.rating === undefined ? t('unrated') : <span className="vs-stars" aria-label={brew.rating + ' / ' + ratings.length}>{'★'.repeat(brew.rating)}</span> },
  ]
  if (brews.some((brew) => brew.method === 'v60')) {
    rows.push(
      { label: 'hotWater', icon: <Droplets size={17} />, tone: 'leaf',
        amount: (brew) => brew.method === 'v60' ? brew.hotWaterMl : undefined,
        show: (brew) => brew.method === 'v60' ? <UnitValue value={brew.hotWaterMl} unit={t('milliliters')} /> : '—' },
      { label: 'pours', icon: <GlassWater size={17} />, tone: 'leaf',
        amount: (brew) => brew.method === 'v60' ? brew.poursMl.length : undefined,
        show: (brew) => brew.method === 'v60' ? <UnitValue value={brew.poursMl.length} /> : '—' },
    )
  }
  if (brews.some((brew) => brew.method === 'v60' && brew.mode === 'iced')) {
    rows.push({ label: 'ice', icon: <Snowflake size={17} />, tone: 'leaf',
      amount: (brew) => brew.method === 'v60' ? brew.iceG : undefined,
      show: (brew) => brew.method === 'v60' ? <UnitValue value={brew.iceG} unit={t('grams')} /> : '—' })
  }
  if (brews.some((brew) => brew.method === 'espresso')) {
    rows.push({ label: 'yieldOut', icon: <Coffee size={17} />, tone: 'honey',
      amount: (brew) => brew.method === 'espresso' ? brew.yieldG : undefined,
      show: (brew) => brew.method === 'espresso' ? <UnitValue value={brew.yieldG} unit={t('grams')} /> : '—' })
  }
  return rows
}

/** Numbers each brew within its bean, newest highest, so a pick reads "Excelso #3" instead of a date. */
function brewOrdinals(brews: readonly Brew[]) {
  const seen = new Map<string, number>()
  const total = new Map<string, number>()
  for (const brew of brews) total.set(brew.beanId, (total.get(brew.beanId) ?? 0) + 1)
  return new Map(brews.map((brew) => {
    const count = (seen.get(brew.beanId) ?? 0) + 1
    seen.set(brew.beanId, count)
    return [brew.id, (total.get(brew.beanId) ?? 0) - count + 1]
  }))
}

function BrewPick({ side, brew, brews, disabledId, beanNames, ordinals, onPick, t }: {
  side: 'a' | 'b'; brew: Brew; brews: Brew[]; disabledId: string; beanNames: ReadonlyMap<string, string>
  ordinals: ReadonlyMap<string, number>; onPick: (id: string) => void; t: Translate
}) {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (open) element?.showModal()
    return () => element?.close()
  }, [open])
  const label = t(side === 'a' ? 'compareFirstBrew' : 'compareSecondBrew')
  const card = (item: Brew) => <>
    <MethodIcon brew={item} />
    <span className="min-w-0 flex-1">
      <strong dir="auto">{beanNames.get(item.beanId) ?? t('missingRecord')} <small dir="ltr">#{ordinals.get(item.id)}</small></strong>
      <MetaPills items={[methodLabel(item, t), item.rating && '★'.repeat(item.rating)]} />
    </span>
  </>
  return (
    <>
      <button type="button" className="vs-pick" data-side={side} aria-haspopup="dialog" aria-label={label}
        onClick={() => setOpen(true)}>
        <span className="vs-pick-tag">{side === 'a' ? 'A' : 'B'}</span>
        {card(brew)}
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      {open && (
        <dialog ref={dialog} className="sheet" aria-label={label}
          onCancel={(event) => { event.preventDefault(); setOpen(false) }}
          onClick={(event) => { if (event.target === event.currentTarget) setOpen(false) }}>
          <span className="sheet-grip" aria-hidden="true" />
          <div className="sheet-body">
            <h2 className="sheet-title">{label}</h2>
            <ul className="vs-options">
              {brews.slice(0, 60).map((item) => (
                <li key={item.id}>
                  <button type="button" className="vs-option" aria-pressed={item.id === brew.id}
                    disabled={item.id === disabledId} onClick={() => { onPick(item.id); setOpen(false) }}>
                    {card(item)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </dialog>
      )}
    </>
  )
}

function BrewComparison({ brews, beanNames, t }: {
  brews: Brew[]; beanNames: ReadonlyMap<string, string>; t: Translate
}) {
  const [firstId, setFirstId] = useState(brews[0]?.id ?? '')
  const [secondId, setSecondId] = useState(brews[1]?.id ?? '')
  const ordinals = useMemo(() => brewOrdinals(brews), [brews])
  const pair = comparisonPair(brews, firstId, secondId)
  if (!pair) return null
  const [first, second] = pair

  return (
    <Section title={t('compareBrews')} icon={<Columns2 size={20} />} tone="plum">
      <div className="vs-pickers">
        <BrewPick side="a" brew={first} brews={brews} disabledId={second.id} beanNames={beanNames}
          ordinals={ordinals} onPick={setFirstId} t={t} />
        <span className="vs-badge" aria-hidden="true">VS</span>
        <BrewPick side="b" brew={second} brews={brews} disabledId={first.id} beanNames={beanNames}
          ordinals={ordinals} onPick={setSecondId} t={t} />
      </div>
      <ul className="vs-rows" key={first.id + second.id} aria-label={t('compareBrews')}>
        {comparisonRows(pair, t).map((row, index) => {
          const a = row.amount?.(first)
          const b = row.amount?.(second)
          const max = Math.max(a ?? 0, b ?? 0)
          const differs = a !== undefined && b !== undefined && a !== b
          return (
            <li key={row.label} style={{ '--i': index } as CSSProperties}>
              <span className="vs-value" data-side="a" data-lead={differs && a > b ? '' : undefined}>
                {row.show(first)}
                {max > 0 && a !== undefined && <span className="vs-bar" style={{ '--w': a / max } as CSSProperties} />}
              </span>
              <span className="vs-label"><GlassIcon tone={row.tone} size="sm">{row.icon}</GlassIcon>{t(row.label)}</span>
              <span className="vs-value" data-side="b" data-lead={differs && b > a ? '' : undefined}>
                {row.show(second)}
                {max > 0 && b !== undefined && <span className="vs-bar" style={{ '--w': b / max } as CSSProperties} />}
              </span>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

export function BrewDetails({ brew, bean, grinder, locale, t }: {
  brew: Brew; bean?: Bean; grinder?: Grinder; locale: Locale; t: Translate
}) {
  const isV60 = brew.method === 'v60'

  return (
    <div className="page-stack brew-page">
      <PageHeading title={t('brewDetails')} action={(
        <a href={paths.history} className="button button-secondary">{t('backToHistory')}</a>
      )} />
      <div className="panel detail-summary">
        <div className="detail-identity">
          <MethodIcon brew={brew} size="lg" />
          <div>
            <span className="detail-method"><bdi>{methodLabel(brew, t)}</bdi></span>
            {brew.favorite && <span className="favorite-label"><Star size={14} fill="currentColor" aria-hidden="true" />{brew.favorite.name}</span>}
            <h2 dir="auto">{bean?.name ?? t('missingRecord')}</h2>
            <time dateTime={brew.brewedAt}>
              {formatDate(brew.brewedAt, locale, { dateStyle: 'medium', timeStyle: 'short' })}
            </time>
          </div>
          {brew.rating && <RatingBadge rating={brew.rating} t={t} />}
          <StarButton brew={brew} bean={bean} t={t} />
        </div>
        <div className="button-row">
          <a className="button button-primary" href={paths.repeatBrew(brew.id)}>
            <RotateCcw size={18} />{t(brew.favorite ? 'useRecipeNow' : 'repeatBrew')}
          </a>
          <a className="button button-secondary" href={paths.editBrew(brew.id)}>
            <Pencil size={17} />{t('edit')}
          </a>
          <RenameFavorite brew={brew} t={t} />
        </div>
      </div>

      <QuickLog key={brew.id + brew.updatedAt} brew={brew} t={t} />
      <Section title={t('recipe')}>
        {brew.taste && (
          <p className="last-taste">{t('cupTaste')} <strong>{tasteEmoji[brew.taste]} {t(brew.taste)}</strong></p>
        )}
        <dl className="recipe-hero">
          <div><dt>{t('ratio')}</dt><dd><UnitValue value={ratioFor(brew)} /></dd></div>
          <div><dt>{t('dose')}</dt><dd><UnitValue value={brew.doseG} unit={t('grams')} /></dd></div>
          <div><dt>{t('elapsed')}</dt><dd>{isV60
            ? <UnitValue value={formatTime(brew.timeSec)} />
            : <UnitValue value={brew.timeSec} unit={t('seconds')} />}</dd></div>
        </dl>
        <dl className="metrics-grid">
          {isV60 ? (
            <>
              <Metric icon={<Droplets size={19} />} tone="leaf" label={t('hotWater')}><UnitValue value={brew.hotWaterMl} unit={t('milliliters')} /></Metric>
              {brew.mode === 'iced' && <Metric icon={<Snowflake size={19} />} tone="leaf" label={t('ice')}><UnitValue value={brew.iceG} unit={t('grams')} /></Metric>}
            </>
          ) : (
            <Metric icon={<Coffee size={19} />} tone="honey" label={t('yieldOut')}>
              <UnitValue value={brew.yieldG} unit={t('grams')} />
              {brew.manualYield && <span className="field-hint block">{t('manualYield')}</span>}
            </Metric>
          )}
          <Metric icon={<Thermometer size={19} />} tone="cherry" label={t('temp')}><UnitValue value={brew.temperatureC} unit={t('celsius')} /></Metric>
        </dl>
        <div className="grinder-row">
          <GlassIcon tone="roast"><Settings2 size={20} /></GlassIcon>
          <div className="min-w-0 flex-1">
            <span className="muted text-sm">{t('grinder')}</span>
            <strong className="block" dir="auto">{grinder?.name ?? t('missingRecord')}</strong>
          </div>
          <div className="grind-pill">
            <span>{t('grindSetting')}</span>
            <strong dir="auto">{brew.grindSetting}</strong>
          </div>
        </div>
        {isV60 && (
          <div className="detail-pours">
            <h3>{t('pours')}</h3>
            <ol className="pour-timeline">
              {brew.poursMl.map((volume, index) => (
                <li key={index} style={{ flexGrow: volume, '--i': index } as CSSProperties}
                  aria-label={t('pour') + ' ' + (index + 1) + ': ' + volume + ' ' + t('milliliters')}>
                  <span className="pour-index">{index + 1}</span>
                  <strong>{volume}</strong>
                </li>
              ))}
            </ol>
            <p className="field-hint"><bdi dir="ltr">{brew.poursMl.join(' + ')} = {brew.hotWaterMl} {t('milliliters')}</bdi></p>
          </div>
        )}
      </Section>

      {(brew.flavors.length > 0 || brew.notes) && (
        <Section title={t('tasting')}>
          <div className="section-stack">
            <NoteTiles tags={brew.flavors} t={t} compact />
            {brew.notes && <p className="brew-notes" dir="auto">{brew.notes}</p>}
          </div>
        </Section>
      )}
    </div>
  )
}
