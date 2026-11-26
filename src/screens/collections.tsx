import { Bean as BeanIcon, Camera, Pencil, Plus, Settings2, TimerReset } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { localDate, roastFreshness, roastWindow } from '../coffee'
import {
  EmptyState, FlavorBadges, FlavorPicker, FormActions, FormErrors, InputField, issueLabels,
  PageHeading, Section, Segmented, SelectField,
} from '../components'
import { coffee, bagPhoto, quickFreshnessLevels, roastLevels } from '../config'
import { saveBean, saveGrinder } from '../db'
import { formatDate } from '../i18n'
import type { Message, Translate } from '../i18n'
import { beanSchema, grinderSchema } from '../models'
import type { Bean, FlavorTag, Grinder, Locale, QuickFreshness, ReferenceBean, RoastLevel } from '../models'
import { PrintAction } from '../print-action'
import { bagFlavors, switchBagFlavors } from '../bag-flavors'
import { readBagPhoto } from '../photo'
import { applyReferenceFacts } from '../reference-beans'
import type { ReferenceFact, ReferenceField } from '../reference-beans'
import { ReferenceBeanField } from '../reference-field'
import { navigate, paths } from '../routes'

export function BeansScreen({ beans, locale, t }: {
  beans: Bean[]; locale: Locale; t: Translate
}) {
  const add = <a className="button button-primary" href={paths.addBean}><Plus size={18} />{t('addBean')}</a>
  return (
    <div className="page-stack">
      <PageHeading title={t('beans')} subtitle={t('beansSubtitle')} action={beans.length ? add : undefined} />
      <a className="button button-secondary" href={paths.roasters}>{t('roasters')}</a>
      {beans.length ? (
        <ul className="collection-grid">
          {beans.map((bean) => {
            const age = bean.freshness.kind === 'quick'
              ? bean.freshness.level
              : roastFreshness(bean.freshness.roastedOn)
            return (
              <li className="panel collection-card" key={bean.id}>
                <div className="collection-main">
                  {bean.photo
                    ? <img className="bean-thumb" src={bean.photo} alt={t('photo')} loading="lazy" />
                    : <span className="collection-icon"><BeanIcon size={24} /></span>}
                  <div className="collection-title">
                    <h2 dir="auto">{bean.name}</h2>
                    <p><bdi>{bean.origin}</bdi> · <bdi>{bean.region}</bdi></p>
                  </div>
                  <a href={paths.editBean(bean.id)} className="button button-quiet icon-button"
                    aria-label={t('editBean') + ' ' + bean.name} title={t('editBean')}>
                    <Pencil size={18} />
                  </a>
                </div>
                <div className="collection-meta">
                  <span className="roast-badge" data-roast={bean.roast}>{t(bean.roast)}</span>
                  {age && <span className="subtle-badge" data-age={age}>{t(age)}</span>}
                  {bean.freshness.kind === 'precise' && (
                    <bdi className="muted">{formatDate(bean.freshness.roastedOn, locale)}</bdi>
                  )}
                </div>
                <details>
                  <summary className="button button-quiet">{t('peakAdvisor')}</summary>
                  <p className="muted">{t('peakHint')}</p>
                  {bean.freshness.kind === 'precise' ? (['filter', 'espresso'] as const).map(method => {
                    const date = bean.freshness.kind === 'precise' && bean.freshness.roastedOn
                    const status = date && roastWindow(date, method)
                    return status && <p key={method}><strong>{t(method)}</strong> · {t(status)} · {t('peakDaysLabel')} <bdi>{coffee.peakDays[method].join('–')}</bdi></p>
                  }) : <p>{t('peakDateNeeded')}</p>}
                </details>
                <p className="collection-process">
                  <bdi>{bean.variety}</bdi> · <bdi>{bean.process}</bdi>
                  {bean.roaster && <> · <bdi>{bean.roaster}</bdi></>}
                </p>
                <PrintAction label={t('printBean')} content={() => <>
                  <h1>{bean.name}</h1><p>{bean.roaster}</p>
                  <p>{bean.origin} · {bean.region}</p><p>{bean.variety} · {bean.process} · {t(bean.roast)}</p>
                  {bean.body && <p>{t('body')} · {bean.body}</p>}
                  {bean.freshness.kind === 'precise' && <p>{t('roastedOn')} · {formatDate(bean.freshness.roastedOn, locale)}</p>}
                  <p>{bean.bagTags.map(tag => t(tag)).join(' · ')}</p>
                </>} />
                {!!bean.bagTags.length && <FlavorBadges tags={bean.bagTags} t={t} />}
              </li>
            )
          })}
        </ul>
      ) : <EmptyState title={t('noBeansTitle')} description={t('noBeansText')}
        icon={<BeanIcon size={30} />} action={add} />}
    </div>
  )
}

const beanFields = [
  ['name', 'beanName'], ['origin', 'origin'], ['region', 'region'], ['variety', 'variety'], ['process', 'process'],
] as const

const quickLabels = { fresh: 'quickFresh', medium: 'quickMedium', old: 'quickOld' } as const

export function BeanForm({ source, preset, references, next, onSaved, locale, t }: {
  source?: Bean; preset?: ReferenceBean; references: readonly ReferenceBean[]; next: string
  onSaved: (message: Message) => void; locale: Locale; t: Translate
}) {
  const [previous] = useState(source)
  const [details, setDetails] = useState({
    name: previous?.name ?? preset?.name ?? '',
    origin: previous?.origin ?? preset?.origin ?? '',
    region: previous?.region ?? preset?.region ?? '',
    variety: previous?.variety ?? preset?.variety ?? '',
    process: previous?.process ?? preset?.process ?? '',
    roast: previous?.roast ?? preset?.roast ?? ('' as const),
    body: previous?.body ?? preset?.body ?? '',
    roaster: previous?.roaster ?? preset?.roaster ?? '',
  })
  const [referenceSource, setReferenceSource] = useState(previous?.referenceSource ?? preset?.sourceUrl)
  const [lastReference, setLastReference] = useState<ReferenceBean | undefined>(preset)
  const [editedFacts, setEditedFacts] = useState<Partial<Record<ReferenceFact, true>>>({})
  const [kind, setKind] = useState<Bean['freshness']['kind']>(previous?.freshness.kind ?? 'quick')
  const [quick, setQuick] = useState<QuickFreshness | ''>(
    previous?.freshness.kind === 'quick' ? previous.freshness.level : '',
  )
  const [roastedOn, setRoastedOn] = useState(
    previous?.freshness.kind === 'precise' ? previous.freshness.roastedOn : '',
  )
  const [tags, setTags] = useState<FlavorTag[]>(() => previous?.bagTags ?? bagFlavors(preset?.tastingNotes))
  const [photo, setPhoto] = useState(previous?.photo)
  const [photoError, setPhotoError] = useState(false)
  const [readingPhoto, setReadingPhoto] = useState(false)
  const photoInput = useRef<HTMLInputElement>(null)
  const [errors, setErrors] = useState<Message[]>([])
  const [saving, setSaving] = useState(false)
  const preciseLevel = roastFreshness(roastedOn)
  const optional = ' · ' + t('optional')

  function changeReferenceField(field: ReferenceField, value: string) {
    setDetails((current) => ({ ...current, [field]: value }))
    setReferenceSource(undefined)
  }

  function chooseReference(bean: ReferenceBean) {
    const prior = lastReference ?? references.find((item) => item.sourceUrl === previous?.referenceSource)
    setDetails((current) => ({
      ...current,
      body: current.body && current.body !== prior?.body ? current.body : bean.body ?? '',
      name: bean.name,
      origin: bean.origin,
      roaster: bean.roaster,
      ...applyReferenceFacts(current, bean, prior, editedFacts),
    }))
    if (bean.sourceUrl !== prior?.sourceUrl) {
      setTags(current => switchBagFlavors(current, prior?.tastingNotes, bean.tastingNotes))
    }
    setLastReference(bean)
    setReferenceSource(bean.sourceUrl)
  }

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setReadingPhoto(true)
    setPhotoError(false)
    try {
      setPhoto(await readBagPhoto(file))
    } catch {
      setPhotoError(true)
    } finally {
      setReadingPhoto(false)
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving || readingPhoto) return
    const now = new Date().toISOString()
    const parsed = beanSchema.safeParse({
      ...details,
      id: previous?.id ?? crypto.randomUUID(),
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
      body: details.body.trim() || undefined,
      roaster: details.roaster.trim() || undefined,
      referenceSource,
      bagTags: tags,
      freshness: kind === 'quick' ? { kind, level: quick } : { kind, roastedOn },
      photo,
    })
    if (!parsed.success) {
      setErrors(issueLabels(parsed.error.issues, {
        ...Object.fromEntries(beanFields),
        roast: 'roast',
        freshness: kind === 'quick' ? 'chooseFreshness' : 'futureRoastDate',
      }))
      return
    }
    if (kind === 'precise' && !preciseLevel) {
      setErrors(['futureRoastDate'])
      return
    }
    setSaving(true)
    setErrors([])
    try {
      await saveBean(parsed.data, previous)
      onSaved('beanSaved')
      navigate(next)
    } catch {
      setErrors(['saveFailed'])
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack narrow-page">
      <PageHeading title={t(previous ? 'editBean' : 'addBean')} />
      <form className="form-stack" onSubmit={submit} noValidate>
        <FormErrors errors={errors} t={t} />
        <Section title={t('beanInfo')} icon={<BeanIcon size={20} />}>
          <div className="fields-grid">
            {beanFields.map(([key, label]) => key === 'name' || key === 'origin' ? (
              <ReferenceBeanField key={key} field={key} label={t(label)} suggestionLabel={t('referenceSuggestions')}
                required value={details[key]} references={references} onPick={chooseReference}
                onChange={(value) => changeReferenceField(key, value)} />
            ) : (
              <InputField key={key} label={t(label)} dir="auto" required value={details[key]}
                onChange={(event) => {
                  setDetails({ ...details, [key]: event.target.value })
                  if (key === 'variety' || key === 'process') setEditedFacts({ ...editedFacts, [key]: true })
                }} />
            ))}
            <SelectField label={t('roast')} required value={details.roast}
              onChange={(event) => {
                setDetails({ ...details, roast: event.target.value as RoastLevel | '' })
                setEditedFacts({ ...editedFacts, roast: true })
              }}>
              <option value="">{t('chooseRoast')}</option>
              {roastLevels.map((level) => <option key={level} value={level}>{t(level)}</option>)}
            </SelectField>
            <ReferenceBeanField field="roaster" label={t('roaster') + optional} suggestionLabel={t('referenceSuggestions')}
              value={details.roaster} references={references} onPick={chooseReference}
              onChange={(value) => changeReferenceField('roaster', value)} />
            <InputField label={t('body') + optional} dir="auto" value={details.body}
              onChange={(event) => setDetails({ ...details, body: event.target.value })} />
          </div>
        </Section>

        <Section title={t('freshness')} icon={<TimerReset size={20} />}>
          <div className="section-stack">
            <Segmented label={t('freshness')} value={kind} onChange={setKind}
              options={[{ value: 'quick', label: t('quick') }, { value: 'precise', label: t('precise') }]} />
            {kind === 'quick' ? (
              <SelectField label={t('chooseFreshness')} value={quick} required
                onChange={(event) => setQuick(event.target.value as QuickFreshness | '')}>
                <option value="">{t('chooseFreshness')}</option>
                {quickFreshnessLevels.map((level) => <option key={level} value={level}>{t(quickLabels[level])}</option>)}
              </SelectField>
            ) : (
              <InputField label={t('roastedOn')} type="date" dir="ltr" max={localDate()} required
                value={roastedOn} onChange={(event) => setRoastedOn(event.target.value)}
                hint={preciseLevel
                  ? <span className="subtle-badge" data-age={preciseLevel}>{t(preciseLevel)}</span>
                  : t('dateHint')} />
            )}
          </div>
        </Section>

        <Section title={t('bagTags')}>
          <FlavorPicker label={t('bagTags')} value={tags} onChange={setTags} t={t} locale={locale} />
        </Section>

        <Section title={t('photo')} icon={<Camera size={20} />}>
          <div className="photo-controls">
            {photo && <img src={photo} alt={t('photo')} className="bag-preview" />}
            <div>
              <p className="field-hint">{t('photoHint')}</p>
              <div className="button-row">
                <input ref={photoInput} type="file" accept={bagPhoto.mimeTypes.join(',')}
                  hidden aria-label={t('uploadPhoto')} onChange={choosePhoto} />
                <button type="button" className="button button-secondary" disabled={readingPhoto}
                  onClick={() => photoInput.current?.click()}>{t(readingPhoto ? 'readingPhoto' : 'uploadPhoto')}</button>
                {photo && <button type="button" className="button button-quiet" disabled={readingPhoto}
                  onClick={() => { setPhoto(undefined); setPhotoError(false) }}>{t('removePhoto')}</button>}
              </div>
              {photoError && <p className="inline-error" role="alert">{t('invalidPhoto')}</p>}
            </div>
          </div>
        </Section>

        <FormActions label={t('saveBean')} t={t} cancelHref={next} saving={saving} disabled={readingPhoto} />
      </form>
    </div>
  )
}

export function GrindersScreen({ grinders, t }: { grinders: Grinder[]; t: Translate }) {
  const add = <a className="button button-primary" href={paths.addGrinder}><Plus size={18} />{t('addGrinder')}</a>
  return (
    <div className="page-stack">
      <PageHeading title={t('grinders')} subtitle={t('grindersSubtitle')} action={grinders.length ? add : undefined} />
      {grinders.length ? (
        <ul className="collection-grid">
          {grinders.map((grinder) => (
            <li key={grinder.id} className="panel collection-card">
              <div className="collection-main">
                <span className="collection-icon"><Settings2 size={24} /></span>
                <div className="collection-title">
                  <h2 dir="auto">{grinder.name}</h2>
                  <p dir="auto">{grinder.defaultSetting || t('noDefaultSetting')}</p>
                </div>
                <a href={paths.editGrinder(grinder.id)} className="button button-quiet icon-button"
                  aria-label={t('editGrinder') + ' ' + grinder.name} title={t('editGrinder')}>
                  <Pencil size={18} />
                </a>
              </div>
            </li>
          ))}
        </ul>
      ) : <EmptyState title={t('noGrindersTitle')} description={t('noGrindersText')}
        icon={<Settings2 size={30} />} action={add} />}
    </div>
  )
}

export function GrinderForm({ source, next, onSaved, t }: {
  source?: Grinder; next: string; onSaved: (message: Message) => void; t: Translate
}) {
  const [previous] = useState(source)
  const [name, setName] = useState(previous?.name ?? '')
  const [setting, setSetting] = useState(previous?.defaultSetting ?? '')
  const [errors, setErrors] = useState<Message[]>([])
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    const now = new Date().toISOString()
    const parsed = grinderSchema.safeParse({
      id: previous?.id ?? crypto.randomUUID(),
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
      name,
      defaultSetting: setting,
    })
    if (!parsed.success) {
      setErrors(['grinderName'])
      return
    }
    setSaving(true)
    setErrors([])
    try {
      await saveGrinder(parsed.data, previous)
      onSaved('grinderSaved')
      navigate(next)
    } catch {
      setErrors(['saveFailed'])
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack narrow-page">
      <PageHeading title={t(previous ? 'editGrinder' : 'addGrinder')} />
      <form className="form-stack" onSubmit={submit} noValidate>
        <FormErrors errors={errors} t={t} />
        <Section title={t('grinder')} icon={<Settings2 size={20} />}>
          <div className="section-stack">
            <InputField label={t('grinderName')} dir="auto" value={name} required
              onChange={(event) => setName(event.target.value)} />
            <InputField label={t('defaultSetting')} hint={t('grinderHint')} dir="auto"
              placeholder={t('settingExample')} value={setting} onChange={(event) => setSetting(event.target.value)} />
          </div>
        </Section>
        <FormActions label={t('saveGrinder')} t={t} cancelHref={next} saving={saving} />
      </form>
    </div>
  )
}
