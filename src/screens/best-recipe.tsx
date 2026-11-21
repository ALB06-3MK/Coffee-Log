import { Trophy } from 'lucide-react'
import { publishedRecipe, rankRatedBrews, savedBrewRatio } from '../brew-recipe'
import { RatingBadge, Section } from '../components'
import { formatDate } from '../i18n'
import type { Translate } from '../i18n'
import type { Bean, Brew, Locale, ReferenceBean } from '../models'

const initiallyVisible = 3

export function BestRecipe({ bean, brews, references, locale, t }: {
  bean: Bean
  brews: readonly Brew[]
  references: readonly ReferenceBean[]
  locale: Locale
  t: Translate
}) {
  const recipes = rankRatedBrews(brews, bean.id)
  const cards = recipes.map((brew) => (
    <li key={brew.id} className="space-y-2 rounded-xl border border-[var(--line)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">
          {t(brew.method)}{brew.method === 'v60' && <> · {t(brew.mode)}</>}
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <time dateTime={brew.brewedAt} className="muted text-sm">
            {formatDate(brew.brewedAt, locale)}
          </time>
          <RatingBadge rating={brew.rating} t={t} />
        </div>
      </div>
      <dl className="metrics-grid">
        <Measure label={t('grindSetting')} value={brew.grindSetting} />
        <Measure label={t('ratio')} value={savedBrewRatio(brew) ?? '—'} direction="ltr" />
        <Measure label={t('temp')} value={brew.temperatureC} unit={t('celsius')} direction="ltr" />
        {brew.method === 'v60' && (
          <Measure label={t('pours')} value={brew.poursMl.join(' + ')} unit={t('milliliters')} direction="ltr" />
        )}
      </dl>
    </li>
  ))

  const source = bean.referenceSource
  const recipe = publishedRecipe(references, source)
  return (
    <Section title={t('bestRecipe')} icon={<Trophy size={20} aria-hidden="true" />}>
      {cards.length === 0 && <p className="muted">{t('noRatedRecipes')}</p>}
      {cards.length > 0 && <ol className="space-y-3">{cards.slice(0, initiallyVisible)}</ol>}
      {cards.length > initiallyVisible && (
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">
            {t('moreRatedRecipes')}
          </summary>
          <ol start={initiallyVisible + 1} className="space-y-3">{cards.slice(initiallyVisible)}</ol>
        </details>
      )}
      {recipe && source && (
        <div className="mt-4 space-y-2 border-t border-[var(--line)] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">{t('roasterSuggestion')} · {t(recipe.method)}</h3>
            <a href={source} target="_blank" rel="noopener noreferrer" className="button button-secondary">
              {t('recipeSource')}
            </a>
          </div>
          <dl className="metrics-grid">
            <PositiveMeasure label={t('dose')} value={recipe.doseG} unit={t('grams')} />
            <PositiveMeasure label={t('yieldOut')} value={recipe.yieldG} unit={t('grams')} />
            <PositiveMeasure label={t('hotWater')} value={recipe.hotWaterMl} unit={t('milliliters')} />
            <PositiveMeasure label={t('ice')} value={recipe.iceG} unit={t('grams')} />
            <PositiveMeasure label={t('temp')} value={recipe.temperatureC} unit={t('celsius')} />
            <PositiveMeasure label={t('elapsed')} value={recipe.timeSec} unit={t('seconds')} />
            {!!recipe.poursMl?.length && (
              <Measure label={t('pours')} value={recipe.poursMl.join(' + ')} unit={t('milliliters')} direction="ltr" />
            )}
          </dl>
        </div>
      )}
    </Section>
  )
}

function Measure({ label, value, unit, direction = 'auto' }: {
  label: string
  value: string | number
  unit?: string
  direction?: 'auto' | 'ltr'
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd><bdi dir={direction}>{value}{unit && ' ' + unit}</bdi></dd>
    </div>
  )
}

function PositiveMeasure({ label, value, unit }: { label: string; value?: number; unit: string }) {
  if (value === undefined || value <= 0) return null
  return <Measure label={label} value={value} unit={unit} direction="ltr" />
}
