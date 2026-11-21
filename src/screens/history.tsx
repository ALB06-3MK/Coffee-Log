import { CalendarDays, Coffee, GlassWater, ListFilter, NotebookPen, Pencil, Plus, RotateCcw } from 'lucide-react'
import { brewRatio, localDate, v60WaterTotal } from '../coffee'
import { EmptyState, FlavorBadges, PageHeading, RatingBadge, Section, SelectField } from '../components'
import { brewMethods, ratings } from '../config'
import { formatDate, formatTime } from '../i18n'
import type { Translate } from '../i18n'
import type { Bean, Brew, BrewMethod, Grinder, Locale } from '../models'
import { paths } from '../routes'

export type HistoryFilters = { beanId: string; method: BrewMethod | ''; rating: number | '' }
export const emptyHistoryFilters: HistoryFilters = { beanId: '', method: '', rating: '' }

function methodLabel(brew: Brew, t: Translate) {
  return brew.method === 'v60' ? t(brew.method) + ' · ' + t(brew.mode) : t(brew.method)
}

function ratioFor(brew: Brew) {
  const output = brew.method === 'espresso' ? brew.yieldG : v60WaterTotal(brew.hotWaterMl, brew.iceG)
  return brewRatio(brew.doseG, output) ?? '—'
}

export function HistoryScreen({ beans, brews, filters, onFilters, locale, t }: {
  beans: Bean[]
  brews: Brew[]
  filters: HistoryFilters
  onFilters: (filters: HistoryFilters) => void
  locale: Locale
  t: Translate
}) {
  const beanNames = new Map(beans.map((bean) => [bean.id, bean.name]))
  const beanId = beanNames.has(filters.beanId) ? filters.beanId : ''
  const filtered = brews.filter((brew) =>
    (!beanId || beanId === brew.beanId)
    && (!filters.method || filters.method === brew.method)
    && (!filters.rating || filters.rating === brew.rating),
  )
  const hasFilters = Boolean(beanId || filters.method || filters.rating)
  const today = new Date()

  return (
    <div className="page-stack history-page">
      <PageHeading title={t('history')} action={(
        <div className="date-display">
          <CalendarDays size={17} aria-hidden="true" />
          <time dateTime={localDate(today)}>{formatDate(today, locale, { weekday: 'long', day: 'numeric', month: 'long' })}</time>
        </div>
      )} />
      <section className="history-hero" aria-labelledby="hero-title">
        <img className="hero-image" src="/coffee-hero.jpg" alt="" fetchPriority="high" />
        <div className="hero-content">
          <h2 id="hero-title">{t('heroTitle')}</h2>
          <p>{t('heroText')}</p>
          <a href={paths.newBrew} className="button button-hero">
            <Plus size={19} aria-hidden="true" />{t('newBrew')}
          </a>
        </div>
      </section>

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
          <ul className="brew-list">
            {filtered.map((brew) => (
              <li key={brew.id}>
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
              </li>
            ))}
          </ul>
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
