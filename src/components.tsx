import { ChevronDown, Search, Star, X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { flavorGroups, ratings } from './config'
import { categoryEmoji, flavorCategory, flavorEmoji, noteVisual } from './flavor-icons'
import { translations } from './i18n'
import type { Message, Translate } from './i18n'
import type { FlavorTag, Locale } from './models'

export type Tone = 'cherry' | 'leaf' | 'honey' | 'plum' | 'roast'

export function GlassIcon({ children, tone = 'cherry', size, emoji, label }: {
  children?: ReactNode; tone?: string; size?: 'sm' | 'lg' | 'xl'; emoji?: string; label?: string
}) {
  return (
    <span className="glass-icon" data-tone={tone} data-size={size} role={label ? 'img' : undefined}
      aria-label={label} aria-hidden={label ? undefined : true}>
      {emoji ? <span className="emoji">{emoji}</span> : children}
    </span>
  )
}

export function PageHeading({
  title, subtitle, action,
}: { title: string; subtitle?: string; action?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  return (
    <header className="page-heading">
      <div>
        <h1 ref={heading} tabIndex={-1}>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </header>
  )
}

export function Section({
  title, children, icon, tone = 'cherry', className = '',
}: { title: string; children: ReactNode; icon?: ReactNode; tone?: string; className?: string }) {
  const id = useId()
  return (
    <section className={'panel form-section ' + className} aria-labelledby={id}>
      <div className="section-heading">
        {icon && <GlassIcon tone={tone}>{icon}</GlassIcon>}
        <h2 id={id}>{title}</h2>
      </div>
      {children}
    </section>
  )
}

export function EmptyState({
  title, description, icon, action, tone = 'cherry',
}: { title: string; description: string; icon: ReactNode; action?: ReactNode; tone?: string }) {
  return (
    <div className="panel empty-state">
      <GlassIcon tone={tone} size="xl">{icon}</GlassIcon>
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  )
}

type LabeledField = { label: ReactNode; hint?: ReactNode }

export function InputField({
  label, hint, unit, id: providedId, ...props
}: ComponentProps<'input'> & LabeledField & { unit?: string }) {
  const fieldId = useId()
  const id = providedId ?? fieldId
  const hintId = hint ? id + '-hint' : undefined
  const unitId = unit ? id + '-unit' : undefined
  const describedBy = [unitId, hintId].filter(Boolean).join(' ') || undefined
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={unit ? 'input-with-unit' : undefined}>
        <input {...props} id={id} aria-describedby={describedBy} />
        {unit && <span className="input-unit" id={unitId}>{unit}</span>}
      </div>
      {hint && <div className="field-hint" id={hintId}>{hint}</div>}
    </div>
  )
}

export function SearchField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="search-field">
      <Search size={18} aria-hidden="true" />
      <input type="search" aria-label={label} placeholder={label} value={value} dir="auto"
        onChange={(event) => onChange(event.target.value)} />
    </div>
  )
}

export function SelectField({
  label, hint, id: providedId, children, ...props
}: ComponentProps<'select'> & LabeledField) {
  const fieldId = useId()
  const id = providedId ?? fieldId
  const hintId = hint ? id + '-hint' : undefined
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="select-control">
        <select {...props} id={id} aria-describedby={hintId}>{children}</select>
        <ChevronDown size={16} aria-hidden="true" />
      </div>
      {hint && <div className="field-hint" id={hintId}>{hint}</div>}
    </div>
  )
}

export function NotesField({ t, value, onChange }: {
  t: Translate; value: string; onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{t('notes')}</label>
      <textarea id={id} rows={3} dir="auto" value={value} placeholder={t('notesPlaceholder')}
        onChange={(event) => onChange(event.target.value)} />
    </div>
  )
}

export function Segmented<T extends string>({ label, options, value, onChange }: {
  label: string
  options: readonly { value: T; label: string; icon?: ReactNode }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}>
          {option.icon}{option.label}
        </button>
      ))}
    </div>
  )
}

const arabic = translations('ar')
const english = translations('en')

export function FlavorPicker({ value, onChange, locale, t, label }: {
  value: FlavorTag[]
  onChange: (value: FlavorTag[]) => void
  locale: Locale
  t: Translate
  label: string
}) {
  return (
    <div className="flavor-layout">
    <div className="flavor-groups" role="group" aria-label={label}>
      {flavorGroups.map(({ category, tags }) => {
        const chosen = tags.filter((tag) => value.includes(tag)).length
        return (
          <details key={category} className="flavor-group" data-tone={category} open={chosen > 0 || undefined}>
            <summary>
              <GlassIcon tone={category} emoji={categoryEmoji[category]} />
              <span>{t(category)}</span>
              {chosen > 0 && <span className="count" aria-label={String(chosen)}>{chosen}</span>}
              <ChevronDown size={18} className="chevron" aria-hidden="true" />
            </summary>
            <div className="chip-list">
              {tags.map((tag) => {
                const selected = value.includes(tag)
                return (
                  <button type="button" className="flavor-chip" key={tag} aria-pressed={selected}
                    onClick={() => onChange(selected ? value.filter((item) => item !== tag) : [...value, tag])}>
                    <span className="emoji" aria-hidden="true">{flavorEmoji[tag]}</span>
                    <span className="flavor-chip-labels">
                      <span lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
                        {locale === 'ar' ? arabic(tag) : english(tag)}
                      </span>
                      <span lang={locale === 'ar' ? 'en' : 'ar'} dir={locale === 'ar' ? 'ltr' : 'rtl'}>
                        {locale === 'ar' ? english(tag) : arabic(tag)}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </details>
        )
      })}
    </div>
    <aside className="flavor-summary" aria-live="polite">
      <h3>{t('chosenFlavors')} {value.length > 0 && <span className="count">{value.length}</span>}</h3>
      {value.length ? (
        <ul>
          {value.map((tag) => (
            <li key={tag} data-tone={flavorCategory(tag)}>
              <span className="emoji" aria-hidden="true">{flavorEmoji[tag]}</span>
              <span className="min-w-0 flex-1">{t(tag)}</span>
              <button type="button" aria-label={t('removeFlavor') + ' ' + t(tag)}
                onClick={() => onChange(value.filter((item) => item !== tag))}><X size={15} /></button>
            </li>
          ))}
        </ul>
      ) : <p className="muted">{t('noFlavorsYet')}</p>}
    </aside>
    </div>
  )
}

export function FlavorBadges({ tags, t }: { tags: FlavorTag[]; t: Translate }) {
  return (
    <ul className="flavor-badges">
      {tags.map((tag) => <li key={tag}><span aria-hidden="true">{flavorEmoji[tag]}</span>{t(tag)}</li>)}
    </ul>
  )
}

/** Large, readable tiles for tasting notes (catalog text or chips). */
/** Short facts shown as soft pills instead of a dot-separated line. */
export function MetaPills({ items, className = '' }: { items: (ReactNode | false | undefined | null | '')[]; className?: string }) {
  const shown = items.filter((item) => item !== false && item !== undefined && item !== null && item !== '')
  if (!shown.length) return null
  return (
    <span className={'meta-pills ' + className}>
      {shown.map((item, index) => <span key={index} className="meta-pill"><bdi>{item}</bdi></span>)}
    </span>
  )
}

/** Keeps Latin runs such as "(Anaerobic Natural)" intact inside Arabic text. */
export function MixedText({ text = '' }: { text?: string }) {
  const parts = text.split(/(\(?[A-Za-z][A-Za-z0-9 .'&/+-]*\)?)/)
  return <>{parts.map((part, index) => index % 2 ? <bdi key={index} dir="ltr">{part}</bdi> : part)}</>
}

export function NoteTiles({ notes, tags, t, compact }: {
  notes?: readonly string[]; tags?: readonly FlavorTag[]; t: Translate; compact?: boolean
}) {
  const items = notes?.length
    ? notes.map((note) => ({ key: note, label: note, ...noteVisual(note) }))
    : (tags ?? []).map((tag) => ({ key: tag, label: t(tag), emoji: flavorEmoji[tag], category: flavorCategory(tag) }))
  if (!items.length) return null
  return (
    <ul className="note-tiles" data-compact={compact || undefined}>
      {items.map((item) => (
        <li key={item.key} className="note-tile">
          <GlassIcon tone={item.category} emoji={item.emoji} size={compact ? undefined : 'lg'} />
          <span dir="auto">{item.label}</span>
        </li>
      ))}
    </ul>
  )
}

export function RatingPicker({ value, onChange, t }: {
  value: number | undefined
  onChange: (value: number | undefined) => void
  t: Translate
}) {
  return (
    <div className="rating-field">
      <span className="field-label">{t('rating')}</span>
      <div className="rating-buttons" role="group" aria-label={t('rating')}>
        {ratings.map((score) => (
          <button type="button" key={score} className="rating-button"
            aria-label={score + ' / ' + ratings.length + ' ' + t('stars')}
            aria-pressed={score === value} onClick={() => onChange(score === value ? undefined : score)}>
            <Star size={28} className={score <= (value ?? 0) ? 'filled-star' : undefined} aria-hidden="true" />
          </button>
        ))}
        <bdi className="rating-value">{value ? value + ' / ' + ratings.length : t('unrated')}</bdi>
      </div>
    </div>
  )
}

export function RatingBadge({ rating, t }: { rating: number; t: Translate }) {
  return (
    <span className="rating-badge" aria-label={rating + ' / ' + ratings.length + ' ' + t('stars')}>
      <Star size={14} className="filled-star" aria-hidden="true" />
      <bdi dir="ltr">{rating} / {ratings.length}</bdi>
    </span>
  )
}

export function FormErrors({ errors, t }: { errors: readonly Message[]; t: Translate }) {
  const summary = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (errors.length) summary.current?.focus()
  }, [errors])
  if (!errors.length) return null

  return (
    <div className="form-errors" role="alert" tabIndex={-1} ref={summary}>
      <strong>{t('checkFields')}</strong>
      <ul>{errors.map((error) => <li key={error}>{t(error)}</li>)}</ul>
    </div>
  )
}

export function issueLabels(
  issues: readonly { path: readonly PropertyKey[] }[],
  labels: Readonly<Partial<Record<string, Message>>>,
): Message[] {
  return [...new Set(issues.map(({ path }) => labels[String(path[0])] ?? 'saveFailed'))]
}

export function FormActions({ cancelHref, saving, label, t, disabled = false }: {
  cancelHref: string; saving: boolean; label: string; t: Translate; disabled?: boolean
}) {
  return (
    <div className="form-actions">
      <button type="submit" className="button button-primary" disabled={saving || disabled}>
        {saving ? t('saving') : label}
      </button>
      <a href={cancelHref} className="button button-quiet">{t('cancel')}</a>
    </div>
  )
}
