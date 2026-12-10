import { newId } from '../id'
import {
  Bean as BeanIcon, Coffee, Droplets, Lightbulb, Minus, Plus, Sparkles, Star, Timer,
} from 'lucide-react'
import { EspressoArt, IcedArt, V60Art } from '../illustrations'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import {
  brewRatio, dialInAdvice, distributePours, espressoTimeWarning, espressoYield, joinTime, splitTime, suggestedTemperature,
  updateEspressoDose, v60Defaults, v60WaterTotal,
} from '../coffee'
import type { DialInStep, TasteResult } from '../coffee'
import {
  FlavorPicker, FormActions, FormErrors, InputField, issueLabels, NotesField, PageHeading,
  RatingPicker, Section, SelectField,
} from '../components'
import { coffee, tasteEmoji, tasteResults } from '../config'
import { saveBrew } from '../db'
import type { Message, Translate } from '../i18n'
import { brewSchema } from '../models'
import type { Bean, Brew, BrewMethod, BrewMode, FlavorTag, Grinder, Locale } from '../models'
import { navigate, paths } from '../routes'
import { recentFirst } from '../quick-log'
import { numberRange, StepField, WheelField, withValue } from '../wheel-picker'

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

export function BrewForm({ source, intent, beans, grinders, brews, onSaved, locale, t, initialTime, initialMethod, imported, initialAmounts }: {
  imported?: boolean
  initialAmounts?: { dose?: number; liquid?: number; pours?: number[]; ice?: number }
  initialTime?: number
  initialMethod?: string
  source?: Brew
  intent: BrewIntent
  beans: Bean[]
  grinders: Grinder[]
  brews: readonly Brew[]
  onSaved: (message: Message) => void
  locale: Locale
  t: Translate
}) {
  const [original] = useState(source)
  const [method, setMethod] = useState<BrewMethod>(original?.method ?? (initialMethod === 'espresso' ? 'espresso' : 'v60'))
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
  const [taste, setTaste] = useState<TasteResult | undefined>(original?.taste)
  const [pending, setPending] = useState<Brew>()
  const [errors, setErrors] = useState<Message[]>([])
  const [saving, setSaving] = useState(false)

  const originalV60 = original?.method === 'v60' ? original : undefined
  const originalEspresso = original?.method === 'espresso' ? original : undefined
  const [mode, setMode] = useState<BrewMode>(originalV60?.mode ?? (initialMethod === 'iced' ? 'iced' : 'hot'))
  const timed = initialTime ? String(initialTime) : ''
  const [v60, setV60] = useState(() => {
    const draft = {
    dose: String(originalV60?.doseG ?? (initialMethod !== 'espresso' ? initialAmounts?.dose : undefined) ?? coffee.v60.doseG),
    time: originalV60 ? String(originalV60.timeSec) : initialMethod === 'espresso' ? '' : timed,
    hot: v60ModeDraft('hot', originalV60),
    iced: v60ModeDraft('iced', originalV60),
    }
    // Amounts typed on the Brew now! screen fill the matching mode.
    const water = Math.round(initialAmounts?.liquid ?? 0)
    if (!originalV60 && initialMethod !== 'espresso' && water > 0) {
      const mode = initialMethod === 'iced' ? 'iced' : 'hot'
      // Use the pours from the timer only when they add up to the hot water.
      const given = initialAmounts?.pours ?? []
      const pours = given.reduce((sum, value) => sum + value, 0) === water ? given.map(String) : []
      const ice = Math.round(initialAmounts?.ice ?? 0)
      draft[mode] = { ...draft[mode], hotWater: String(water), ...(mode === 'iced' && ice > 0 ? { ice: String(ice) } : {}), ...(pours.length ? { pours } : {}) }
    }
    return draft
  })
  const [espresso, setEspresso] = useState(() => ({
    dose: String(originalEspresso?.doseG ?? (initialMethod === 'espresso' ? initialAmounts?.dose : undefined) ?? coffee.espresso.doseG),
    yield: String(originalEspresso?.yieldG ?? (initialMethod === 'espresso' ? initialAmounts?.liquid : undefined) ?? espressoYield(coffee.espresso.doseG)),
    manual: originalEspresso?.manualYield ?? (initialMethod === 'espresso' && Boolean(initialAmounts?.liquid)),
    time: originalEspresso ? String(originalEspresso.timeSec) : initialMethod === 'espresso' ? timed : '',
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
  const advice = dialInAdvice(taste, {
    method, mode, timeSec: Number(time), doseG: Number(dose),
    waterOrYield: method === 'espresso' ? Number(espresso.yield) : effectiveWater,
  })
  const lastTasted = brews.find((item) => item.beanId === beanId && item.taste && item.id !== original?.id)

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
      id: previous?.id ?? newId(),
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
      taste,
      // Editing keeps the star; a repeat is a new brew and starts without one.
      favorite: previous?.favorite,
      ...measurements,
    })
    if (!parsed.success) {
      setErrors(issueLabels(parsed.error.issues, brewIssueLabels))
      return
    }
    setErrors([])
    // A cup that needs adjusting shows the dial-in advice before the final save.
    if (advice.length && advice[0]?.change !== 'keepRecipe') {
      setPending(parsed.data)
      return
    }
    await save(parsed.data)
  }

  async function save(brew: Brew) {
    const previous = intent === 'edit' ? original : undefined
    setPending(undefined)
    setSaving(true)
    try {
      await saveBrew(brew, previous)
      onSaved('brewSaved')
      navigate(paths.brew(brew.id))
    } catch {
      setErrors(['saveFailed'])
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack brew-page">
      <PageHeading title={t(imported ? 'importedTitle' : titles[intent])}
        subtitle={imported ? t('importedHint') : intent === 'repeat' ? t('repeatHint') : undefined} />
      <form className="form-stack" onSubmit={submit} noValidate>
        <FormErrors errors={errors} t={t} />

        {intent === 'new' && !initialTime && !imported && (
          <a className="import-banner" href={paths.importRecipe}>
            <span className="emoji" aria-hidden="true">📥</span>
            <span className="flex-1"><strong>{t('importRecipe')}</strong><small className="block">{t('importRecipeHint')}</small></span>
          </a>
        )}

        {intent === 'new' && !initialTime && !imported && (
          <a className="brew-now-banner" href={paths.brewNow}>
            <span className="brew-now-pulse" aria-hidden="true"><Timer size={22} /></span>
            <span className="flex-1"><strong>{t('brewNow')}</strong><small className="block">{t('brewNowHint')}</small></span>
          </a>
        )}

        <Section title={t('method')} icon={<Coffee size={20} />}>
          <div className="method-cards" role="group" aria-label={t('method')}>
            {([
              { key: 'v60-hot', art: <V60Art />, label: t('v60'), note: t('hot'), on: method === 'v60' && mode === 'hot', pick: () => { setMethod('v60'); setMode('hot') } },
              { key: 'v60-iced', art: <IcedArt />, label: t('v60'), note: t('iced'), on: method === 'v60' && mode === 'iced', pick: () => { setMethod('v60'); setMode('iced') } },
              { key: 'espresso', art: <EspressoArt />, label: t('espresso'), note: t('espressoShot'), on: method === 'espresso', pick: () => setMethod('espresso') },
            ] as const).map((card) => (
              <button key={card.key} type="button" className="method-card" aria-pressed={card.on} onClick={card.pick}>
                {card.art}
                <span>{card.label}<small className="block">{card.note}</small></span>
              </button>
            ))}
          </div>
        </Section>

        <Section title={t('brewContext')} icon={<BeanIcon size={20} />} tone="roast">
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
          </div>
          <div className="grind-row">
            <InputField label={t('grindSetting')} value={grindSetting} required dir="auto"
              placeholder={t('settingExample')} onChange={(event) => setGrindSetting(event.target.value)} />
            <p className="grind-tip" key={method + mode} role="note">
              <Lightbulb size={18} aria-hidden="true" className="shrink-0" />
              <span><strong>{t('grindTipTitle')}</strong>
                {t(method === 'espresso' ? 'grindFine' : mode === 'iced' ? 'grindFinerV60' : 'grindMediumFine')}</span>
            </p>
          </div>
        </Section>

        <Section title={t('measurements')} icon={<Droplets size={20} />} tone="leaf">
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
            <WheelField label={t(method === 'v60' ? 'dose' : 'doseIn')} t={t}
              display={(dose || '—') + ' ' + t('grams')}
              columns={[{
                label: t('dose'), unit: t('grams'), value: Number(dose),
                values: withValue(method === 'v60' ? numberRange(10, 40, 0.5) : numberRange(7, 25, 0.5), Number(dose)),
              }]}
              onChange={([value]) => changeDose(String(value))} />
            {method === 'v60' ? (
              <>
                <StepField label={t('hotWater')} unit={t('milliliters')} step={10} value={hotWater}
                  onChange={(value) => changeV60ModeFields({
                    hotWater: value,
                    pours: distributePours(Number(value), pours.length),
                  })} />
                {mode === 'iced' && (
                  <StepField label={t('ice')} unit={t('grams')} step={10} value={ice}
                    onChange={(value) => changeV60ModeFields({ ice: value })} />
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
            <WheelField label={t('temp')} t={t} display={(temperature || '—') + ' ' + t('celsius')}
              columns={[{
                label: t('temp'), unit: t('celsius'), value: Number(temperature),
                values: withValue(numberRange(85, 95), Number(temperature)),
              }]}
              onChange={([value]) => setTemperatureOverride(String(value))}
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
            {method === 'v60' ? (
              <WheelField label={t('elapsed')} t={t} hint={t('brewTimeHint')}
                display={v60.time ? splitTime(v60.time).minutes + ':' + splitTime(v60.time).seconds.padStart(2, '0') : '—:——'}
                columns={[
                  { label: t('minutes'), unit: t('minutesShort'), values: numberRange(0, 25),
                    value: Number(splitTime(v60.time || '180').minutes) },
                  { label: t('secondsLong'), unit: t('seconds'), values: numberRange(0, 59),
                    value: Number(splitTime(v60.time || '180').seconds), format: (value) => String(value).padStart(2, '0') },
                ]}
                onChange={([minutes, seconds]) => setV60({ ...v60, time: joinTime(String(minutes), String(seconds)) })} />
            ) : (
              <WheelField label={t('elapsed')} t={t} display={(time || '—') + ' ' + t('seconds')}
                columns={[{ label: t('secondsLong'), unit: t('seconds'), value: Number(time || 30),
                  values: withValue(numberRange(10, 60), Number(time || 30)) }]}
                onChange={([value]) => setEspresso({ ...espresso, time: String(value) })}
                hint={<span>{t('espressoTimeHint')} <bdi dir="ltr">{warningMin}–{warningMax} {t('seconds')}</bdi></span>} />
            )}
          </div>
          {espressoWarning && <p className="inline-warning" role="status">{t('espressoWarning')}</p>}
          {method === 'v60' && (
            <PoursEditor pours={pours} hotWater={hotWater} t={t}
              onChange={(values) => changeV60ModeFields({ pours: values })} />
          )}
        </Section>

        <Section title={t('flavorTitle')} icon={<Sparkles size={20} />} tone="plum">
          <p className="section-intro">{t('flavorHint')}</p>
          <FlavorPicker label={t('flavorTitle')} value={flavors} onChange={setFlavors} locale={locale} t={t} />
        </Section>

        <Section title={t('cupTaste')} icon={<span aria-hidden="true">👅</span>} tone="cherry">
          <p className="section-intro">{t('cupTasteHint')}</p>
          {lastTasted?.taste && (
            <p className="last-taste">{t('lastTime')} <strong>{tasteEmoji[lastTasted.taste]} {t(lastTasted.taste)}</strong>
              {lastTasted.grindSetting && <> <span className="meta-pill">{t('grindSetting')} <bdi>{lastTasted.grindSetting}</bdi></span></>}</p>
          )}
          <div className="taste-grid" role="group" aria-label={t('cupTaste')}>
            {tasteResults.map((item) => (
              <button key={item} type="button" className="taste-choice" data-taste={item} aria-pressed={taste === item}
                onClick={() => setTaste(taste === item ? undefined : item)}>
                <span className="emoji" aria-hidden="true">{tasteEmoji[item]}</span>{t(item)}
              </button>
            ))}
          </div>
          {advice.length > 0 && <DialInList advice={advice} t={t} key={taste} />}
          <a className="text-action mt-2 inline-block" href={paths.tasteGuide}>{t('tasteGuideLink')}</a>
        </Section>

        <Section title={t('tasting')} icon={<Star size={20} />} tone="honey">
          <div className="section-stack">
            <RatingPicker value={rating} onChange={setRating} t={t} />
            <NotesField value={notes} onChange={setNotes} t={t} />
          </div>
        </Section>

        <FormActions cancelHref={detailPath} saving={saving} label={t('saveBrew')} t={t} />
      </form>
      {pending && taste && (
        <AdviceSheet taste={taste} advice={advice} t={t}
          onSave={() => void save(pending)} onBack={() => setPending(undefined)} />
      )}
    </div>
  )
}

const changeIcons = {
  grindFiner: '🔽', grindCoarser: '🔼', tempUp: '🔥', tempDown: '❄️', moreCoffee: '➕', lessCoffee: '➖', keepRecipe: '✅',
} as const

export function DialInList({ advice, t }: { advice: DialInStep[]; t: Translate }) {
  return (
    <ol className="dial-in">
      {advice.map((step, index) => (
        <li key={step.change} data-primary={index === 0 || undefined} style={{ '--i': index } as CSSProperties}>
          <span className="emoji" aria-hidden="true">{changeIcons[step.change]}</span>
          <span>
            <strong>{index === 0 ? t(step.change) : t('orTry') + ' ' + t(step.change)}</strong>
            {step.reason && <small className="block">{t(step.reason)}</small>}
          </span>
        </li>
      ))}
    </ol>
  )
}

function AdviceSheet({ taste, advice, t, onSave, onBack }: {
  taste: TasteResult; advice: DialInStep[]; t: Translate; onSave: () => void; onBack: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="advice-title"
      onCancel={(event) => { event.preventDefault(); onBack() }}>
      <span className="sheet-grip" aria-hidden="true" />
      <div className="sheet-body">
        <div className="sheet-title">
          <span className="advice-emoji" aria-hidden="true">{tasteEmoji[taste]}</span>
          <div>
            <h2 id="advice-title">{t('adviceTitle')} {t(taste)}</h2>
            <p>{t('adviceHint')}</p>
          </div>
        </div>
        <DialInList advice={advice} t={t} />
        <div className="button-row">
          <button type="button" className="button button-primary flex-1" onClick={onSave}>{t('saveAnyway')}</button>
          <button type="button" className="button button-secondary" onClick={onBack}>{t('backToEdit')}</button>
        </div>
      </div>
    </dialog>
  )
}

export function PoursEditor({ pours, hotWater, t, onChange }: {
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
