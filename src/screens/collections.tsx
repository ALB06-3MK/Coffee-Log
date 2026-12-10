import { newId } from '../id'
import { Bean as BeanIcon, Camera, Check, Lightbulb, Pencil, Plus, Settings2, Store, TimerReset, Trash2 } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, CSSProperties, FormEvent } from 'react'
import { beansOfRoaster, roasterInitial, roasterLabel, startsWithTerm } from '../catalog-labels'
import { localDate, roastFreshness, roastWindow } from '../coffee'
import {
  EmptyState, FlavorPicker, FormActions, FormErrors, GlassIcon, InputField, issueLabels, MetaPills, MixedText,
  NoteTiles, PageHeading, Section, Segmented, SelectField,
} from '../components'
import { coffee, bagPhoto, grindGuides, grinderPresets, quickFreshnessLevels, roastLevels } from '../config'
import { deleteUnusedGrinder, saveBean, saveGrinder } from '../db'
import { noteVisual, shownFlag } from '../flavor-icons'
import { formatDate } from '../i18n'
import type { Message, Translate } from '../i18n'
import { GrinderArt } from '../illustrations'
import { beanSchema, grinderSchema } from '../models'
import type { Bean, FlavorTag, Grinder, Locale, QuickFreshness, ReferenceBean, RoastLevel } from '../models'
import { PrintAction } from '../print-action'
import { bagFlavors, switchBagFlavors } from '../bag-flavors'
import { readBagPhoto } from '../photo'
import { applyReferenceFacts, searchText } from '../reference-beans'
import type { ReferenceFact, ReferenceField } from '../reference-beans'
import { ReferenceBeanField } from '../reference-field'
import { navigate, paths } from '../routes'

export function BeanTabs({ active, t }: { active: 'mine' | 'roasters'; t: Translate }) {
  return (
    <nav className="tabs" aria-label={t('beans')}>
      <a href={paths.beans} aria-current={active === 'mine' ? 'page' : undefined}><BeanIcon size={18} aria-hidden="true" />{t('myBeans')}</a>
      <a href={paths.roasters} aria-current={active === 'roasters' ? 'page' : undefined}><Store size={18} aria-hidden="true" />{t('roasters')}</a>
      <a href={paths.tasteGuide}><span aria-hidden="true">👅</span>{t('tasteGuideTab')}</a>
    </nav>
  )
}

/** Roaster field that lists matching roasters as you type, e.g. "اك" shows اكتوبر. */
function RoasterSearch({ value, references, onChange, t }: {
  value: string; references: readonly ReferenceBean[]; onChange: (value: string) => void; t: Translate
}) {
  const [focused, setFocused] = useState(false)
  const id = useId()
  const roasters = useMemo(() => {
    const map = new Map<string, { label: string; other: string; count: number }>()
    for (const bean of references) {
      const key = searchText(bean.roaster)
      const row = map.get(key)
      if (row) row.count += 1
      else map.set(key, { label: roasterLabel(bean), other: bean.roaster, count: 1 })
    }
    return [...map.values()]
  }, [references])
  const term = searchText(value)
  const exact = roasters.some((row) => searchText(row.label) === term || searchText(row.other) === term)
  const matches = !term || exact ? [] : roasters
    .map((row) => {
      const names = [searchText(row.label), searchText(row.other)]
      const rank = names.some((name) => name.startsWith(term)) ? 0 : [row.label, row.other].some((name) => startsWithTerm(name, term)) ? 1 : -1
      return { row, rank }
    })
    .filter(({ rank }) => rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.row.label.localeCompare(b.row.label))
    .slice(0, 8)
  return (
    <div className="field roaster-search">
      <label className="field-label" htmlFor={id}>{t('roaster')}</label>
      <input id={id} className="input" dir="auto" autoComplete="off" value={value} role="combobox"
        aria-expanded={focused && matches.length > 0} aria-controls={id + '-list'} placeholder={t('roasterSearchHint')}
        onFocus={() => setFocused(true)} onBlur={() => window.setTimeout(() => setFocused(false), 150)}
        onChange={(event) => onChange(event.target.value)} />
      {focused && matches.length > 0 && (
        <ul id={id + '-list'} className="roaster-matches" role="listbox" aria-label={t('roasters')}>
          {matches.map(({ row }, index) => (
            <li key={row.other} style={{ '--i': index } as CSSProperties}>
              <button type="button" role="option" aria-selected={false}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => { onChange(row.label); setFocused(false) }}>
                <span className="monogram" aria-hidden="true">{roasterInitial(row.label)}</span>
                <span className="min-w-0 flex-1">
                  <strong dir="auto">{row.label}</strong>
                  {row.other !== row.label && <small dir="auto">{row.other}</small>}
                </span>
                <small>{row.count} {t('beansCount')}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function BeansScreen({ beans, locale, t }: {
  beans: Bean[]; locale: Locale; t: Translate
}) {
  const add = <a className="button button-primary" href={paths.addBean}><Plus size={18} />{t('addBean')}</a>
  return (
    <div className="page-stack">
      <PageHeading title={t('beans')} subtitle={t('beansSubtitle')} action={beans.length ? add : undefined} />
      <BeanTabs active="mine" t={t} />
      {beans.length ? (
        <ul className="collection-grid">
          {beans.map((bean) => <BeanCard key={bean.id} bean={bean} locale={locale} t={t} />)}
        </ul>
      ) : <EmptyState title={t('noBeansTitle')} description={t('noBeansText')}
        icon={<BeanIcon size={34} />} tone="roast" action={<div className="button-row justify-center">
          {add}<a className="button button-secondary" href={paths.roasters}><Store size={18} />{t('browseRoasters')}</a>
        </div>} />}
    </div>
  )
}

function BeanCard({ bean, locale, t }: { bean: Bean; locale: Locale; t: Translate }) {
  const age = bean.freshness.kind === 'quick' ? bean.freshness.level : roastFreshness(bean.freshness.roastedOn)
  const flag = shownFlag(bean.origin)
  const facts = ([['region', bean.region], ['variety', bean.variety], ['process', bean.process], ['body', bean.body]] as const)
    .filter(([, value]) => value)
  return (
    <li className="panel collection-card">
      <div className="collection-main">
        {bean.photo
          ? <img className="bean-thumb" src={bean.photo} alt={t('photo')} loading="lazy" />
          : <GlassIcon tone="roast" size="lg" emoji={flag || undefined}>{!flag && <BeanIcon size={24} />}</GlassIcon>}
        <div className="collection-title">
          <h2 dir="auto">{bean.name}</h2>
          <MetaPills items={[bean.roaster, bean.origin]} />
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
      {facts.length > 0 && (
        <dl className="bean-facts">
          {facts.map(([key, value]) => <div key={key}><dt>{t(key)}</dt><dd><MixedText text={value} /></dd></div>)}
        </dl>
      )}
      <NoteTiles notes={bean.bagNotes} tags={bean.bagTags} t={t} compact />
      <details className="peak">
        <summary className="button button-quiet">{t('peakAdvisor')}</summary>
        <p className="muted">{t('peakHint')}</p>
        {bean.freshness.kind === 'precise' ? (['filter', 'espresso'] as const).map(method => {
          const date = bean.freshness.kind === 'precise' && bean.freshness.roastedOn
          const status = date && roastWindow(date, method)
          return status && <p key={method}><strong>{t(method)}</strong> <MetaPills items={[t(status), <>{t('peakDaysLabel')} <bdi dir="ltr">{coffee.peakDays[method].join('–')}</bdi></>]} /></p>
        }) : <p>{t('peakDateNeeded')}</p>}
      </details>
      <div className="card-actions">
        <PrintAction label={t('printBean')} content={() => <>
          <h1>{bean.name}</h1><p>{bean.roaster}</p>
          <p>{[bean.origin, bean.region].filter(Boolean).join(' · ')}</p>
          <p>{[bean.variety, bean.process, t(bean.roast)].filter(Boolean).join(' · ')}</p>
          {bean.body && <p>{t('body')} · {bean.body}</p>}
          {bean.freshness.kind === 'precise' && <p>{t('roastedOn')} · {formatDate(bean.freshness.roastedOn, locale)}</p>}
          <p>{(bean.bagNotes?.length ? bean.bagNotes : bean.bagTags.map(tag => t(tag))).join(' · ')}</p>
        </>} />
      </div>
    </li>
  )
}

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
    roaster: previous?.roaster ?? (preset ? roasterLabel(preset) : ''),
  })
  const [referenceSource, setReferenceSource] = useState(previous?.referenceSource ?? preset?.sourceUrl)
  const [lastReference, setLastReference] = useState<ReferenceBean | undefined>(preset)
  const [bagNotes, setBagNotes] = useState<string[] | undefined>(previous?.bagNotes ?? preset?.tastingNotes)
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
  const optional = <small className="optional-tag">{t('optional')}</small>
  const roasterBeans = useMemo(() => beansOfRoaster(references, details.roaster), [references, details.roaster])
  const linked = references.find((item) => item.sourceUrl === referenceSource)

  function changeReferenceField(field: ReferenceField, value: string) {
    setDetails((current) => ({ ...current, [field]: value }))
    setReferenceSource(undefined)
  }

  function chooseReference(bean: ReferenceBean) {
    const prior = lastReference ?? references.find((item) => item.sourceUrl === previous?.referenceSource)
    setDetails((current) => ({
      ...current,
      body: current.body && current.body !== prior?.body ? current.body : bean.body ?? '',
      region: current.region && current.region !== prior?.region ? current.region : bean.region ?? '',
      name: bean.name,
      origin: bean.origin,
      roaster: roasterLabel(bean),
      ...applyReferenceFacts(current, bean, prior, editedFacts),
    }))
    if (bean.sourceUrl !== prior?.sourceUrl) {
      setTags(current => switchBagFlavors(current, prior?.tastingNotes, bean.tastingNotes))
      setBagNotes(bean.tastingNotes)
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
      id: previous?.id ?? newId(),
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
      body: details.body.trim() || undefined,
      roaster: details.roaster.trim() || undefined,
      referenceSource,
      bagTags: tags,
      bagNotes: bagNotes?.length ? bagNotes : undefined,
      freshness: kind === 'quick' ? { kind, level: quick } : { kind, roastedOn },
      photo,
    })
    if (!parsed.success) {
      setErrors(issueLabels(parsed.error.issues, {
        name: 'beanName', origin: 'origin', roast: 'roast',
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

  const factField = (key: 'region' | 'variety' | 'process' | 'body') => (
    <InputField key={key} label={<>{t(key)}{optional}</>} dir="auto" value={details[key]}
      onChange={(event) => {
        setDetails({ ...details, [key]: event.target.value })
        if (key === 'variety' || key === 'process') setEditedFacts({ ...editedFacts, [key]: true })
      }} />
  )

  return (
    <div className="page-stack narrow-page">
      <PageHeading title={t(previous ? 'editBean' : 'addBean')} subtitle={previous ? undefined : t('addBeanHint')} />
      <form className="form-stack" onSubmit={submit} noValidate>
        <FormErrors errors={errors} t={t} />

        <Section title={t('fromRoaster')} icon={<Store size={20} />} tone="roast">
          <div className="section-stack">
            <RoasterSearch value={details.roaster} references={references} t={t}
              onChange={(value) => changeReferenceField('roaster', value)} />
            {roasterBeans.length > 0 && (
              <div className="field">
                <span className="field-label">{t('pickFromRoaster')}</span>
                <ul className="roaster-bean-list" aria-label={t('pickFromRoaster')}>
                  {roasterBeans.slice(0, 60).map((bean, index) => {
                    const flag = shownFlag(bean.origin)
                    return (
                      <li key={bean.sourceUrl} style={{ '--i': Math.min(index, 12) } as CSSProperties}>
                        <button type="button" className="roaster-bean" aria-pressed={bean.sourceUrl === referenceSource}
                          onClick={() => chooseReference(bean)}>
                          {flag ? <span className="flag" aria-hidden="true">{flag}</span> : <GlassIcon tone="roast" size="sm" emoji="🫘" />}
                          <span className="min-w-0 flex-1">
                            <strong dir="auto">{bean.name}</strong>
                            <MetaPills items={[bean.origin, bean.process]} />
                            {!!bean.tastingNotes?.length && (
                              <span className="roaster-bean-notes">
                                {bean.tastingNotes.slice(0, 4).map((note) => (
                                  <span key={note}><span aria-hidden="true">{noteVisual(note).emoji}</span> {note}</span>
                                ))}
                              </span>
                            )}
                          </span>
                          {bean.sourceUrl === referenceSource && <Check size={20} className="roaster-bean-check" aria-hidden="true" />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
            {linked && (
              <p className="field-hint flex items-center gap-1.5"><Check size={16} aria-hidden="true" />{t('autoFilled')}</p>
            )}
          </div>
        </Section>

        <Section title={t('beanInfo')} icon={<BeanIcon size={20} />}>
          <div className="fields-grid">
            <ReferenceBeanField field="name" label={t('beanName')} suggestionLabel={t('referenceSuggestions')}
              required value={details.name} references={references} onPick={chooseReference}
              onChange={(value) => changeReferenceField('name', value)} />
            <ReferenceBeanField field="origin" label={t('origin')} suggestionLabel={t('referenceSuggestions')}
              required value={details.origin} references={references} onPick={chooseReference}
              onChange={(value) => changeReferenceField('origin', value)} />
            {factField('region')}
            {factField('variety')}
            {factField('process')}
            {factField('body')}
          </div>
        </Section>

        {!!bagNotes?.length && (
          <Section title={t('roasterNotes')} icon={<Lightbulb size={20} />} tone="honey">
            <NoteTiles notes={bagNotes} t={t} />
          </Section>
        )}

        <Section title={t('freshness')} icon={<TimerReset size={20} />} tone="leaf">
          <div className="section-stack">
            <SelectField label={t('roast')} required value={details.roast}
              onChange={(event) => {
                setDetails({ ...details, roast: event.target.value as RoastLevel | '' })
                setEditedFacts({ ...editedFacts, roast: true })
              }}>
              <option value="">{t('chooseRoast')}</option>
              {roastLevels.map((level) => <option key={level} value={level}>{t(level)}</option>)}
            </SelectField>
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

        <Section title={t('bagTags')} icon={<span aria-hidden="true">🍓</span>} tone="plum">
          <p className="section-intro">{t('bagTagsHint')}</p>
          <FlavorPicker label={t('bagTags')} value={tags} onChange={setTags} t={t} locale={locale} />
        </Section>

        <Section title={t('photo')} icon={<Camera size={20} />} tone="leaf">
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
                <GlassIcon tone="roast" size="lg"><Settings2 size={24} /></GlassIcon>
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
        icon={<GrinderArt className="h-11 w-11" />} tone="roast" action={add} />}
      <GrindGuide t={t} />
    </div>
  )
}

function GrindGuide({ t }: { t: Translate }) {
  return (
    <Section title={t('grindGuide')} icon={<Lightbulb size={20} />} tone="honey">
      <p className="section-intro">{t('grindGuideHint')}</p>
      <ul className="guide-list">
        {grindGuides.map((guide) => (
          <li key={guide.method}>
            <GlassIcon tone={guide.method === 'espressoGuide' ? 'honey' : guide.method === 'v60Iced' ? 'leaf' : 'cherry'}
              emoji={guide.method === 'espressoGuide' ? '☕' : guide.method === 'v60Iced' ? '🧊' : '🫖'} />
            <div>
              <strong>{t(guide.method)}</strong> <span className="meta-pill">{t(guide.texture)}</span>
              <p>{t(guide.tip)}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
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
      id: previous?.id ?? newId(),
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
        <Section title={t('grinder')} icon={<Settings2 size={20} />} tone="roast">
          <div className="section-stack">
            {!previous && (
              <div className="field">
                <span className="field-label">{t('grinderPresets')}</span>
                <ul className="preset-chips">
                  {grinderPresets.map((preset) => (
                    <li key={preset}>
                      <button type="button" dir="ltr" aria-pressed={searchText(name) === searchText(preset)}
                        onClick={() => setName(preset)}>{preset}</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <InputField label={t('grinderName')} dir="auto" value={name} required
              onChange={(event) => setName(event.target.value)} />
            <InputField label={t('defaultSetting')} hint={t('grinderHint')} dir="auto"
              placeholder={t('settingExample')} value={setting} onChange={(event) => setSetting(event.target.value)} />
          </div>
        </Section>
        <GrindGuide t={t} />
        <FormActions label={t('saveGrinder')} t={t} cancelHref={next} saving={saving} />
      </form>
      {previous && (
        <div className="panel form-section">
          <button type="button" className="button button-quiet" disabled={saving} onClick={async () => {
            if (!window.confirm(t('deleteGrinderConfirm'))) return
            try {
              if (await deleteUnusedGrinder(previous.id)) {
                onSaved('grinderDeleted')
                navigate(paths.grinders)
              } else setErrors(['grinderInUse'])
            } catch {
              setErrors(['saveFailed'])
            }
          }}><Trash2 size={18} aria-hidden="true" />{t('deleteGrinder')}</button>
        </div>
      )}
    </div>
  )
}
