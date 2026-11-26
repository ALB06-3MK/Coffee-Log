import {
  Bean as BeanIcon, Coffee, Droplets, Flame, GlassWater, Minus, Plus, Snowflake, Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  brewRatio, distributePours, espressoTimeWarning, espressoYield, suggestedTemperature,
  updateEspressoDose, v60Defaults, v60WaterTotal,
} from '../coffee'
import {
  FlavorPicker, FormActions, FormErrors, InputField, issueLabels, NotesField, PageHeading,
  RatingPicker, Section, Segmented, SelectField,
} from '../components'
import { coffee } from '../config'
import { saveBrew } from '../db'
import type { Message, Translate } from '../i18n'
import { brewSchema } from '../models'
import type { Bean, Brew, BrewMethod, BrewMode, FlavorTag, Grinder, Locale, ReferenceBean } from '../models'
import { navigate, paths } from '../routes'
import { recentFirst } from '../quick-log'
import { BestRecipe } from './best-recipe'

type BrewIntent = 'new' | 'edit' | 'repeat'
type V60Brew = Extract<Brew, { method: 'v60' }>

function v60ModeDraft(mode: BrewMode, brew?: V60Brew) {
  const recipe = brew?.mode === mode ? brew : v60Defaults(mode)
  return {
    hotWater: String(recipe.hotWaterMl),
    ice: String(recipe.iceG),
    pours: recipe.poursMl.map(String),
  }
}

type V60ModeDraft = ReturnType<typeof v60ModeDraft>

const titles = { new: 'newBrew', edit: 'editBrew', repeat: 'repeatTitle' } as const
const brewIssueLabels = {
  beanId: 'chooseBean',
  grinderId: 'chooseGrinder',
  grindSetting: 'grindSetting',
  doseG: 'dose',
  temperatureC: 'temp',
  timeSec: 'elapsed',
  hotWaterMl: 'hotWater',
  iceG: 'ice',
  poursMl: 'pourMismatch',
  yieldG: 'yieldOut',
} as const

export function BrewForm({ source, intent, beans, grinders, brews, references, onSaved, locale, t }: {
  source?: Brew
  intent: BrewIntent
  beans: Bean[]
  grinders: Grinder[]
  brews: readonly Brew[]
  references: readonly ReferenceBean[]
  onSaved: (message: Message) => void
  locale: Locale
  t: Translate
}) {
  const [original] = useState(source)
  const [method, setMethod] = useState<BrewMethod>(original?.method ?? 'v60')
  const [beanId, setBeanId] = useState(original?.beanId ?? brews[0]?.beanId ?? (beans.length === 1 ? beans[0]?.id ?? '' : ''))
  const [grinderId, setGrinderId] = useState(original?.grinderId ?? brews[0]?.grinderId ?? (grinders.length === 1 ? grinders[0]?.id ?? '' : ''))
  const [grindSetting, setGrindSetting] = useState(
    original?.grindSetting ?? grinders.find((grinder) => grinder.id === grinderId)?.defaultSetting ?? '',
  )
  const [temperatureOverride, setTemperatureOverride] = useState(
    original ? String(original.temperatureC) : null,
  )
  const [flavors, setFlavors] = useState<FlavorTag[]>(original?.flavors ?? [])
  const [notes, setNotes] = useState(original?.notes ?? '')
  const [rating, setRating] = useState(original?.rating)
  const [errors, setErrors] = useState<Message[]>([])
  const [saving, setSaving] = useState(false)

  const originalV60 = original?.method === 'v60' ? original : undefined
  const originalEspresso = original?.method === 'espresso' ? original : undefined
  const [mode, setMode] = useState<BrewMode>(originalV60?.mode ?? 'hot')
  const [v60, setV60] = useState(() => ({
    dose: String(originalV60?.doseG ?? coffee.v60.doseG),
    time: originalV60 ? String(originalV60.timeSec) : '',
    hot: v60ModeDraft('hot', originalV60),
    iced: v60ModeDraft('iced', originalV60),
  }))
  const [espresso, setEspresso] = useState(() => ({
    dose: String(originalEspresso?.doseG ?? coffee.espresso.doseG),
    yield: String(originalEspresso?.yieldG ?? espressoYield(coffee.espresso.doseG)),
    manual: originalEspresso?.manualYield ?? false,
    time: originalEspresso ? String(originalEspresso.timeSec) : '',
  }))

  const bean = beans.find((item) => item.id === beanId)
  const suggested = bean ? suggestedTemperature(bean.roast) : undefined
  const temperature = temperatureOverride ?? (suggested ? String(suggested.value) : '')
  const dose = method === 'v60' ? v60.dose : espresso.dose
  const time = method === 'v60' ? v60.time : espresso.time
  const { hotWater, ice, pours } = v60[mode]
  const effectiveWater = v60WaterTotal(Number(hotWater), mode === 'iced' ? Number(ice) : 0)
  const hasWater = Number(hotWater) > 0 && (mode === 'hot' || Number(ice) > 0)
  const ratio = brewRatio(Number(dose), method === 'espresso' ? Number(espresso.yield) : hasWater ? effectiveWater : 0)
  const [warningMin, warningMax] = coffee.espresso.warningTime
  const espressoWarning = method === 'espresso' && Number(time) > 0 && espressoTimeWarning(Number(time))
  const detailPath = original ? paths.brew(original.id) : paths.history

  function changeGrinder(id: string) {
    setGrinderId(id)
    setGrindSetting(grinders.find((grinder) => grinder.id === id)?.defaultSetting ?? '')
  }

  function changeDose(value: string) {
    if (method === 'v60') {
      setV60({ ...v60, dose: value })
    } else {
      setEspresso({ ...espresso, dose: value, yield: updateEspressoDose(value, espresso.yield, espresso.manual) })
    }
  }

  function changeV60ModeFields(change: Partial<V60ModeDraft>) {
    setV60({ ...v60, [mode]: { ...v60[mode], ...change } })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    const previous = intent === 'edit' ? original : undefined
    const now = new Date().toISOString()
    const measurements = method === 'v60'
      ? { method, mode, hotWaterMl: Number(hotWater), iceG: mode === 'hot' ? 0 : Number(ice), poursMl: pours.map(Number) }
      : { method, yieldG: Number(espresso.yield), manualYield: espresso.manual }

    const parsed = brewSchema.safeParse({
      id: previous?.id ?? crypto.randomUUID(),
      brewedAt: previous?.brewedAt ?? now,
      updatedAt: now,
      beanId,
      grinderId,
      grindSetting,
      doseG: Number(dose),
      temperatureC: Number(temperature),
      timeSec: Number(time),
      flavors,
      notes: notes.trim(),
      rating,
      ...measurements,
    })
    if (!parsed.success) {
      setErrors(issueLabels(parsed.error.issues, brewIssueLabels))
      return
    }
    setSaving(true)
    setErrors([])
    try {
      await saveBrew(parsed.data, previous)
      onSaved('brewSaved')
      navigate(paths.brew(parsed.data.id))
    } catch {
      setErrors(['saveFailed'])
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack brew-page">
      <PageHeading title={t(titles[intent])} subtitle={intent === 'repeat' ? t('repeatHint') : undefined} />
      <form className="form-stack" onSubmit={submit} noValidate>
        <FormErrors errors={errors} t={t} />

        <Section title={t('method')} icon={<Coffee size={20} />}>
          <div className="section-stack">
            <Segmented label={t('method')} value={method} onChange={setMethod}
              options={[
                { value: 'v60', label: t('v60'), icon: <GlassWater size={19} /> },
                { value: 'espresso', label: t('espresso'), icon: <Coffee size={19} /> },
              ]} />
            {method === 'v60' && (
              <Segmented label={t('mode')} value={mode} onChange={setMode}
                options={[
                  { value: 'hot', label: t('hot'), icon: <Flame size={18} /> },
                  { value: 'iced', label: t('iced'), icon: <Snowflake size={18} /> },
                ]} />
            )}
          </div>
        </Section>

        <Section title={t('brewContext')} icon={<BeanIcon size={20} />}>
          <div className="fields-grid">
            <SelectField label={t('bean')} value={beanId} required
              onChange={(event) => setBeanId(event.target.value)}>
              <option value="">{t('chooseBean')}</option>
              {recentFirst(beans, brews.map(brew => brew.beanId)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </SelectField>
            <SelectField label={t('grinder')} value={grinderId} required
              onChange={(event) => changeGrinder(event.target.value)}>
              <option value="">{t('chooseGrinder')}</option>
              {recentFirst(grinders, brews.map(brew => brew.grinderId)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </SelectField>
            <InputField label={t('grindSetting')} value={grindSetting} required dir="auto"
              placeholder={t('settingExample')} onChange={(event) => setGrindSetting(event.target.value)} />
          </div>
        </Section>

        {bean && (
          <BestRecipe key={bean.id} bean={bean} brews={brews} references={references} locale={locale} t={t} />
        )}

        <Section title={t('measurements')} icon={<Droplets size={20} />}>
          <div className="recipe-readout">
            <div>
              <span>{t('ratio')}</span>
              <output dir="ltr" aria-live="polite" aria-label={t('ratio')}>{ratio ?? '—'}</output>
            </div>
            {method === 'v60' && (
              <div>
                <span>{t(mode === 'iced' ? 'waterPlusIce' : 'totalWater')}</span>
                <strong dir="ltr">{hasWater ? effectiveWater + ' ' + t('milliliters') : '—'}</strong>
              </div>
            )}
          </div>
          <div className="fields-grid">
            <InputField label={t(method === 'v60' ? 'dose' : 'doseIn')} unit={t('grams')}
              type="number" inputMode="decimal" min="0" step="any" required
              dir="ltr" value={dose} onChange={(event) => changeDose(event.target.value)} />
            {method === 'v60' ? (
              <>
                <InputField label={t('hotWater')} unit={t('milliliters')} type="number" inputMode="numeric"
                  min="1" required dir="ltr" value={hotWater}
                  onChange={(event) => changeV60ModeFields({
                    hotWater: event.target.value,
                    pours: distributePours(Number(event.target.value), pours.length),
                  })} />
                {mode === 'iced' && (
                  <InputField label={t('ice')} unit={t('grams')} type="number" inputMode="numeric"
                    min="1" required dir="ltr" value={ice}
                    onChange={(event) => changeV60ModeFields({ ice: event.target.value })} />
                )}
              </>
            ) : (
              <InputField label={t('yieldOut')} unit={t('grams')} type="number" inputMode="decimal"
                min="0" step="any" required dir="ltr" value={espresso.yield}
                onChange={(event) => setEspresso({ ...espresso, yield: event.target.value, manual: true })}
                hint={espresso.manual && (
                  <button type="button" className="text-action" onClick={() => setEspresso({
                    ...espresso, manual: false, yield: updateEspressoDose(espresso.dose, '', false),
                  })}>
                    {t('resetYield')}
                  </button>
                )} />
            )}
            <InputField label={t('temp')} unit={t('celsius')} type="number" inputMode="decimal" dir="ltr"
              min="0" step="any" required value={temperature}
              onChange={(event) => setTemperatureOverride(event.target.value)}
              hint={suggested && (
                <span className="suggestion">
                  <span>{t('suggested')} <bdi dir="ltr">{suggested.min}–{suggested.max} {t('celsius')}</bdi></span>
                  {temperatureOverride !== null && (
                    <button type="button" className="text-action" onClick={() => setTemperatureOverride(null)}>
                      {t('useSuggested')}
                    </button>
                  )}
                </span>
              )} />
            <InputField label={t('elapsed')} unit={t('seconds')} type="number" inputMode="numeric" dir="ltr"
              min="1" required value={time}
              onChange={(event) => {
                if (method === 'v60') setV60({ ...v60, time: event.target.value })
                else setEspresso({ ...espresso, time: event.target.value })
              }}
              hint={method === 'v60' ? t('brewTimeHint') : (
                <span>{t('espressoTimeHint')} <bdi dir="ltr">{warningMin}–{warningMax} {t('seconds')}</bdi></span>
              )} />
          </div>
          {espressoWarning && <p className="inline-warning" role="status">{t('espressoWarning')}</p>}
          {method === 'v60' && (
            <PoursEditor pours={pours} hotWater={hotWater} t={t}
              onChange={(values) => changeV60ModeFields({ pours: values })} />
          )}
        </Section>

        <Section title={t('flavorTitle')} icon={<Sparkles size={20} />}>
          <p className="section-intro">{t('flavorHint')}</p>
          <FlavorPicker label={t('flavorTitle')} value={flavors} onChange={setFlavors} locale={locale} t={t} />
        </Section>

        <Section title={t('tasting')}>
          <div className="section-stack">
            <RatingPicker value={rating} onChange={setRating} t={t} />
            <NotesField value={notes} onChange={setNotes} t={t} />
          </div>
        </Section>

        <FormActions cancelHref={detailPath} saving={saving} label={t('saveBrew')} t={t} />
      </form>
    </div>
  )
}

function PoursEditor({ pours, hotWater, t, onChange }: {
  pours: string[]; hotWater: string; t: Translate; onChange: (values: string[]) => void
}) {
  const sum = pours.reduce((total, value) => total + Number(value), 0)
  const valid = sum === Number(hotWater) && pours.every((value) => Number.isInteger(Number(value)) && Number(value) > 0)
  const { minPours, maxPours } = coffee.v60
  return (
    <div className="pours-editor">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3>{t('pours')}</h3>
        <div className="stepper" role="group" aria-label={t('pours')}>
          <button type="button" aria-label={t('removePour')} disabled={pours.length <= minPours}
            onClick={() => onChange(distributePours(Number(hotWater), pours.length - 1))}>
            <Minus size={18} />
          </button>
          <output>{pours.length}</output>
          <button type="button" aria-label={t('addPour')} disabled={pours.length >= maxPours}
            onClick={() => onChange(distributePours(Number(hotWater), pours.length + 1))}>
            <Plus size={18} />
          </button>
        </div>
      </div>
      <div className="pour-grid">
        {pours.map((value, index) => (
          <InputField key={index} label={t('pour') + ' ' + (index + 1)} unit={t('milliliters')}
            type="number" inputMode="numeric" min="1" max={Number(hotWater) || undefined}
            required dir="ltr" value={value}
            onChange={(event) => onChange(pours.map((amount, i) => i === index ? event.target.value : amount))} />
        ))}
      </div>
      <p className={valid ? 'field-hint' : 'inline-warning'}>
        {t('pourSum')} <bdi dir="ltr">{sum} / {Number(hotWater)} {t('milliliters')}</bdi>
        {!valid && <span className="block">{t('pourMismatch')}</span>}
      </p>
    </div>
  )
}
