import { CalendarDays, Coffee, Columns2, GlassWater, ListFilter, NotebookPen, Pencil, Plus, RotateCcw } from 'lucide-react'
import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { comparisonPair } from '../brew-comparison'
import { savedBrewRatio } from '../brew-recipe'
import { localDate } from '../coffee'
import { EmptyState, FlavorBadges, PageHeading, RatingBadge, Section, SelectField } from '../components'
import { brewMethods, ratings } from '../config'
import { formatDate, formatTime } from '../i18n'
import type { Message, Translate } from '../i18n'
import type { Bean, Brew, BrewMethod, Grinder, Locale } from '../models'
import { VirtualList } from '../virtual-list'
import { QuickLog } from './quick-log'
import { paths } from '../routes'
import '../brew-comparison.css'

export type HistoryFilters = { beanId: string; method: BrewMethod | ''; rating: number | '' }
export const emptyHistoryFilters: HistoryFilters = { beanId: '', method: '', rating: '' }

function methodLabel(brew: Brew, t: Translate) {
  return brew.method === 'v60' ? t(brew.method) + ' · ' + t(brew.mode) : t(brew.method)
}

function ratioFor(brew: Brew) {
  return savedBrewRatio(brew) ?? '—'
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
          <source media="(max-width: 720px)" srcSet="/coffee-hero-mobile.webp" />
          <img className="hero-image" src="/coffee-hero.jpg" alt="" fetchPriority="high" />
        </picture>
        <div className="hero-content">
          <h2 id="hero-title">{t('heroTitle')}</h2>
          <p>{t('heroText')}</p>
          <a href={paths.newBrew} className="button button-hero">
            <Plus size={19} aria-hidden="true" />{t('newBrew')}
          </a>
        </div>
      </section>
  </>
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
        {showComparison && <BrewComparison brews={brews} beanNames={beanNames} locale={locale} t={t} />}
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
            render={brew => <>
                <a className="panel brew-card" href={paths.brew(brew.id)}>
                  <span className="collection-icon" data-method={brew.method}>
                    {brew.method === 'v60' ? <GlassWater size={23} /> : <Coffee size={23} />}
                  </span>
                  <div className="brew-card-content">
                    <h3 dir="auto">{beanNames.get(brew.beanId) ?? t('missingRecord')}</h3>
                    <p>
                      <bdi>{methodLabel(brew, t)}</bdi>
                      <span aria-hidden="true"> · </span>
                      <time dateTime={brew.brewedAt}>{formatDate(brew.brewedAt, locale)}</time>
                    </p>
                    {!!brew.flavors.length && <FlavorBadges tags={brew.flavors.slice(0, 3)} t={t} />}
                  </div>
                  <div className="brew-card-meta">
                    {brew.rating && <RatingBadge rating={brew.rating} t={t} />}
                    <bdi dir="ltr" className="brew-card-ratio">{ratioFor(brew)}</bdi>
                  </div>
                </a>
                <QuickLog key={brew.updatedAt} brew={brew} t={t} />
            </>} />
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

function UnitValue({ value, unit }: { value: string | number; unit?: string }) {
  return <bdi dir="ltr">{value}{unit && ' ' + unit}</bdi>
}

type ComparisonRow = [Message, (brew: Brew) => ReactNode]

function comparisonRows(brews: readonly Brew[], t: Translate): ComparisonRow[] {
  const rows: ComparisonRow[] = [
    ['method', (brew) => <bdi>{methodLabel(brew, t)}</bdi>],
    ['grindSetting', (brew) => <bdi>{brew.grindSetting}</bdi>],
    ['dose', (brew) => <UnitValue value={brew.doseG} unit={t('grams')} />],
    ['ratio', (brew) => <UnitValue value={ratioFor(brew)} />],
    ['temp', (brew) => <UnitValue value={brew.temperatureC} unit={t('celsius')} />],
    ['elapsed', (brew) => <UnitValue value={brew.timeSec} unit={t('seconds')} />],
    ['rating', (brew) => brew.rating === undefined
      ? t('unrated')
      : <UnitValue value={brew.rating + ' / ' + ratings.length} />],
  ]
  if (brews.some((brew) => brew.method === 'v60')) {
    rows.push(
      ['hotWater', (brew) => brew.method === 'v60'
        ? <UnitValue value={brew.hotWaterMl} unit={t('milliliters')} /> : '—'],
      ['pours', (brew) => brew.method === 'v60'
        ? <UnitValue value={brew.poursMl.join(' + ')} unit={t('milliliters')} /> : '—'],
    )
  }
  if (brews.some((brew) => brew.method === 'v60' && brew.mode === 'iced')) {
    rows.push(['ice', (brew) => brew.method === 'v60'
      ? <UnitValue value={brew.iceG} unit={t('grams')} /> : '—'])
  }
  if (brews.some((brew) => brew.method === 'espresso')) {
    rows.push(['yieldOut', (brew) => brew.method === 'espresso'
      ? <UnitValue value={brew.yieldG} unit={t('grams')} /> : '—'])
  }
  return rows
}

function BrewComparison({ brews, beanNames, locale, t }: {
  brews: Brew[]; beanNames: ReadonlyMap<string, string>; locale: Locale; t: Translate
}) {
  const [firstId, setFirstId] = useState(brews[0]?.id ?? '')
  const [secondId, setSecondId] = useState(brews[1]?.id ?? '')
  const pair = comparisonPair(brews, firstId, secondId)
  if (!pair) return null
  const [first, second] = pair
  const options = brews.map((brew) => ({
    id: brew.id,
    label: [
      beanNames.get(brew.beanId) ?? t('missingRecord'),
      methodLabel(brew, t),
      formatDate(brew.brewedAt, locale, { dateStyle: 'medium', timeStyle: 'medium' }),
    ].join(' · '),
  }))

  return (
    <Section title={t('compareBrews')}>
      <div className="comparison-pickers">
        <SelectField label={t('compareFirstBrew')} value={first.id} onChange={(event) => setFirstId(event.target.value)}>
          {options.map(({ id, label }) => <option key={id} value={id} disabled={id === second.id}>{label}</option>)}
        </SelectField>
        <SelectField label={t('compareSecondBrew')} value={second.id} onChange={(event) => setSecondId(event.target.value)}>
          {options.map(({ id, label }) => <option key={id} value={id} disabled={id === first.id}>{label}</option>)}
        </SelectField>
      </div>
      <table className="comparison-table">
        <thead>
          <tr>
            <th scope="col">{t('compareMeasurement')}</th>
            <th scope="col">{t('compareFirstBrew')}</th>
            <th scope="col">{t('compareSecondBrew')}</th>
          </tr>
        </thead>
        <tbody>
          {comparisonRows(pair, t).map(([label, value]) => (
            <tr key={label}>
              <th scope="row">{t(label)}</th>
              <td>{value(first)}</td>
              <td>{value(second)}</td>
            </tr>
          ))}
        </tbody>
      </table>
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
          <span className="collection-icon" data-method={brew.method}>
            {isV60 ? <GlassWater size={26} /> : <Coffee size={26} />}
          </span>
          <div>
            <span className="detail-method"><bdi>{methodLabel(brew, t)}</bdi></span>
            <h2 dir="auto">{bean?.name ?? t('missingRecord')}</h2>
            <time dateTime={brew.brewedAt}>
              {formatDate(brew.brewedAt, locale, { dateStyle: 'medium', timeStyle: 'short' })}
            </time>
          </div>
          {brew.rating && <RatingBadge rating={brew.rating} t={t} />}
        </div>
        <div className="button-row">
          <a className="button button-primary" href={paths.repeatBrew(brew.id)}>
            <RotateCcw size={18} />{t('repeatBrew')}
          </a>
          <a className="button button-secondary" href={paths.editBrew(brew.id)}>
            <Pencil size={17} />{t('edit')}
          </a>
        </div>
      </div>

      <QuickLog key={brew.id + brew.updatedAt} brew={brew} t={t} />
      <Section title={t('recipe')}>
        <dl className="metrics-grid">
          <div><dt>{t('ratio')}</dt><dd><UnitValue value={ratioFor(brew)} /></dd></div>
          <div><dt>{t('dose')}</dt><dd><UnitValue value={brew.doseG} unit={t('grams')} /></dd></div>
          {isV60 ? (
            <>
              <div><dt>{t('hotWater')}</dt><dd><UnitValue value={brew.hotWaterMl} unit={t('milliliters')} /></dd></div>
              {brew.mode === 'iced' && <div><dt>{t('ice')}</dt><dd><UnitValue value={brew.iceG} unit={t('grams')} /></dd></div>}
            </>
          ) : (
            <div>
              <dt>{t('yieldOut')}</dt>
              <dd><UnitValue value={brew.yieldG} unit={t('grams')} /></dd>
              {brew.manualYield && <span className="field-hint">{t('manualYield')}</span>}
            </div>
          )}
          <div><dt>{t('temp')}</dt><dd><UnitValue value={brew.temperatureC} unit={t('celsius')} /></dd></div>
          <div>
            <dt>{t('elapsed')}</dt>
            <dd>{isV60
              ? <UnitValue value={formatTime(brew.timeSec)} />
              : <UnitValue value={brew.timeSec} unit={t('seconds')} />}</dd>
          </div>
          <div><dt>{t('grinder')}</dt><dd><bdi>{grinder?.name ?? t('missingRecord')}</bdi></dd></div>
          <div><dt>{t('grindSetting')}</dt><dd><bdi>{brew.grindSetting}</bdi></dd></div>
        </dl>
        {isV60 && (
          <div className="detail-pours">
            <h3>{t('pours')}</h3>
            <ol className="detail-pour-list">
              {brew.poursMl.map((volume, index) => (
                <li key={index}>
                  {t('pour')} {index + 1}
                  <strong><UnitValue value={volume} unit={t('milliliters')} /></strong>
                </li>
              ))}
            </ol>
          </div>
        )}
      </Section>

      {(brew.flavors.length > 0 || brew.notes) && (
        <Section title={t('tasting')}>
          <div className="section-stack">
            {!!brew.flavors.length && <FlavorBadges tags={brew.flavors} t={t} />}
            {brew.notes && <p className="brew-notes" dir="auto">{brew.notes}</p>}
          </div>
        </Section>
      )}
    </div>
  )
}
