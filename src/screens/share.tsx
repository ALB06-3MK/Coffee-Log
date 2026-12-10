import { Check, Copy, Image as ImageIcon, Share2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { savedBrewRatio } from '../brew-recipe'
import { roasterLabel } from '../catalog-labels'
import {
  EmptyState, FlavorPicker, GlassIcon, InputField, MetaPills, NoteTiles, PageHeading, Section, Segmented, SelectField,
} from '../components'
import { tasteEmoji } from '../config'
import { shownFlag } from '../flavor-icons'
import { formatTime } from '../i18n'
import type { Translate } from '../i18n'
import type { Bean, Brew, FlavorTag, Locale, ReferenceBean } from '../models'
import { encodeRecipe } from '../recipe-code'
import { searchText } from '../reference-beans'
import { paths } from '../routes'
import { cardImage, shareText } from '../share-card'
import type { ShareCard } from '../share-card'

type Mode = 'manual' | 'brews'
type Method = 'hot' | 'iced' | 'espresso'

function methodName(method: Method, t: Translate) {
  return method === 'espresso' ? t('espresso') : t('v60') + ' ' + t(method)
}

function brewCard(brew: Brew, bean: Bean | undefined, t: Translate): ShareCard {
  const rows = [
    { label: t('dose'), value: brew.doseG + ' g' },
    brew.method === 'v60'
      ? { label: t('hotWater'), value: brew.hotWaterMl + ' ml' }
      : { label: t('yieldOut'), value: brew.yieldG + ' g' },
    ...(brew.method === 'v60' && brew.mode === 'iced' ? [{ label: t('ice'), value: brew.iceG + ' g' }] : []),
    { label: t('ratio'), value: savedBrewRatio(brew) ?? '—' },
    { label: t('temp'), value: brew.temperatureC + ' °C' },
    { label: t('elapsed'), value: brew.method === 'v60' ? formatTime(brew.timeSec) : brew.timeSec + ' sec' },
    ...(brew.method === 'v60' ? [{ label: t('pours'), value: brew.poursMl.join(' + ') + ' ml' }] : []),
  ]
  const notes = bean?.bagNotes?.length ? bean.bagNotes : (bean?.bagTags ?? brew.flavors).map((tag) => t(tag))
  const code = bean && encodeRecipe({
    bean: { name: bean.name, roaster: bean.roaster || undefined, origin: bean.origin, process: bean.process || undefined, roast: bean.roast, notes: notes.slice(0, 8) },
    method: brew.method === 'espresso' ? 'espresso' : brew.mode,
    doseG: brew.doseG, temperatureC: brew.temperatureC, timeSec: brew.timeSec, grind: brew.grindSetting.slice(0, 80),
    ...(brew.method === 'espresso'
      ? { yieldG: brew.yieldG }
      : { waterMl: brew.hotWaterMl, iceG: brew.iceG || undefined, poursMl: brew.poursMl }),
  })
  return {
    code,
    beanName: bean?.name ?? t('missingRecord'),
    roaster: bean?.roaster,
    origin: bean?.origin,
    process: bean?.process,
    notes,
    method: methodName(brew.method === 'espresso' ? 'espresso' : brew.mode, t) + (brew.taste ? '  ' + tasteEmoji[brew.taste] : ''),
    rows,
    rating: brew.rating,
    tried: true,
  }
}

export function ShareScreen({ beans, brews, references, t }: {
  beans: Bean[]; brews: Brew[]; references: readonly ReferenceBean[]; locale: Locale; t: Translate
}) {
  const [mode, setMode] = useState<Mode>(brews.length ? 'brews' : 'manual')
  return (
    <div className="page-stack narrow-page">
      <PageHeading title={t('share')} subtitle={t('shareIntro')} />
      <a className="import-banner" href={paths.importRecipe}>
        <span className="emoji" aria-hidden="true">📷</span>
        <span className="flex-1"><strong>{t('importRecipe')}</strong><small className="block">{t('importFromShare')}</small></span>
      </a>
      <Segmented label={t('share')} value={mode} onChange={setMode}
        options={[{ value: 'brews', label: t('shareFromBrews') }, { value: 'manual', label: t('shareManual') }]} />
      {mode === 'brews'
        ? <FromBrews beans={beans} brews={brews} t={t} />
        : <ManualRecipe beans={beans} references={references} t={t} />}
    </div>
  )
}

function FromBrews({ beans, brews, t }: { beans: Bean[]; brews: Brew[]; t: Translate }) {
  const [chosen, setChosen] = useState<string[]>(() => brews.slice(0, 1).map((brew) => brew.id))
  const beanFor = (brew: Brew) => beans.find((bean) => bean.id === brew.beanId)
  if (!brews.length) {
    return <EmptyState title={t('noBrewsTitle')} description={t('shareNeedsBrew')} icon={<Share2 size={30} />}
      action={<a className="button button-primary" href={paths.newBrew}>{t('newBrew')}</a>} />
  }
  const cards = chosen.flatMap((id) => {
    const brew = brews.find((item) => item.id === id)
    return brew ? [brewCard(brew, beanFor(brew), t)] : []
  })
  return (
    <>
      <Section title={t('pickBrews')} icon={<Check size={20} />} tone="leaf">
        <ul className="share-pick">
          {brews.slice(0, 40).map((brew) => {
            const on = chosen.includes(brew.id)
            return (
              <li key={brew.id}>
                <button type="button" aria-pressed={on} onClick={() => setChosen(on ? chosen.filter((id) => id !== brew.id) : [...chosen, brew.id])}>
                  <span className="share-check" aria-hidden="true">{on && <Check size={16} />}</span>
                  <span className="min-w-0 flex-1">
                    <strong dir="auto">{beanFor(brew)?.name ?? t('missingRecord')}</strong>
                    <MetaPills items={[
                      brew.method === 'espresso' ? t('espresso') : t('v60') + ' ' + t(brew.mode),
                      brew.rating && '★'.repeat(brew.rating),
                      brew.taste && tasteEmoji[brew.taste] + ' ' + t(brew.taste),
                    ]} />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </Section>
      <CardsOutput cards={cards} t={t} />
    </>
  )
}

function ManualRecipe({ beans, references, t }: { beans: Bean[]; references: readonly ReferenceBean[]; t: Translate }) {
  const [beanId, setBeanId] = useState('')
  const [name, setName] = useState('')
  const [roaster, setRoaster] = useState('')
  const [tags, setTags] = useState<FlavorTag[]>([])
  const [method, setMethod] = useState<Method>('hot')
  const [recipe, setRecipe] = useState({ dose: '20', water: '300', ice: '100', yield: '36', temp: '93', time: '3:00', grind: '' })
  const mine = beans.find((bean) => bean.id === beanId)
  const listing = useMemo(() => {
    const term = searchText(name)
    return term ? references.find((bean) => searchText(bean.name) === term && (!roaster || searchText(roasterLabel(bean)) === searchText(roaster) || searchText(bean.roaster) === searchText(roaster))) : undefined
  }, [name, roaster, references])
  const notes = mine?.bagNotes?.length ? mine.bagNotes : listing?.tastingNotes?.length ? listing.tastingNotes : []
  const set = (key: keyof typeof recipe) => (value: string) => setRecipe({ ...recipe, [key]: value })
  const water = method === 'espresso' ? Number(recipe.yield) : Number(recipe.water) + (method === 'iced' ? Number(recipe.ice) : 0)
  const ratio = Number(recipe.dose) > 0 && water > 0 ? '1:' + Number((water / Number(recipe.dose)).toFixed(1)) : '—'
  const allNotes = [...notes, ...tags.map((tag) => t(tag))].filter((note, index, list) => list.indexOf(note) === index)
  const [minutes = '0', secs] = recipe.time.split(':')
  const seconds = secs === undefined ? Number(minutes) : Number(minutes) * 60 + Number(secs)
  const beanName = mine?.name || name.trim()
  const roasterName = mine?.roaster || roaster || (listing && roasterLabel(listing)) || undefined
  const code = encodeRecipe({
    bean: { name: beanName, roaster: roasterName, origin: mine?.origin || listing?.origin || undefined, process: mine?.process || listing?.process || undefined, roast: mine?.roast || listing?.roast, notes: allNotes.slice(0, 8) },
    method, doseG: Number(recipe.dose), temperatureC: Number(recipe.temp), timeSec: seconds > 0 ? Math.round(seconds) : undefined, grind: recipe.grind || undefined,
    ...(method === 'espresso'
      ? { yieldG: Number(recipe.yield) }
      : { waterMl: Number(recipe.water), iceG: method === 'iced' ? Number(recipe.ice) : undefined }),
  })
  const card: ShareCard = {
    code,
    beanName: mine?.name || name || t('beanName'),
    roaster: roasterName,
    origin: mine?.origin || listing?.origin,
    process: mine?.process || listing?.process,
    notes: allNotes,
    method: methodName(method, t),
    rows: [
      { label: t('dose'), value: recipe.dose + ' g' },
      method === 'espresso' ? { label: t('yieldOut'), value: recipe.yield + ' g' } : { label: t('hotWater'), value: recipe.water + ' ml' },
      ...(method === 'iced' ? [{ label: t('ice'), value: recipe.ice + ' g' }] : []),
      { label: t('ratio'), value: ratio },
      { label: t('temp'), value: recipe.temp + ' °C' },
      { label: t('elapsed'), value: recipe.time },
      ...(recipe.grind ? [{ label: t('grindSetting'), value: recipe.grind }] : []),
    ],
    tried: false,
  }
  return (
    <>
      <Section title={t('bean')} icon={<span aria-hidden="true">🫘</span>} tone="roast">
        <div className="fields-grid">
          {beans.length > 0 && (
            <SelectField label={t('fromMyBeans')} value={beanId} onChange={(event) => setBeanId(event.target.value)}>
              <option value="">{t('typeItMyself')}</option>
              {beans.map((bean) => <option key={bean.id} value={bean.id}>{bean.name}</option>)}
            </SelectField>
          )}
          {!mine && <>
            <InputField label={t('beanName')} dir="auto" value={name} list="share-beans" onChange={(event) => setName(event.target.value)} />
            <InputField label={t('roaster')} dir="auto" value={roaster} onChange={(event) => setRoaster(event.target.value)} />
            <datalist id="share-beans">
              {references.slice(0, 400).map((bean) => <option key={bean.sourceUrl} value={bean.name}>{roasterLabel(bean)}</option>)}
            </datalist>
          </>}
        </div>
        {notes.length > 0 && <div className="mt-3"><NoteTiles notes={notes} t={t} compact /></div>}
      </Section>
      <Section title={t('addNotes')} icon={<span aria-hidden="true">🍓</span>} tone="plum">
        <FlavorPicker label={t('addNotes')} value={tags} onChange={setTags} locale="ar" t={t} />
      </Section>
      <Section title={t('recipe')} icon={<span aria-hidden="true">📝</span>} tone="leaf">
        <div className="section-stack">
          <Segmented label={t('method')} value={method} onChange={setMethod}
            options={[{ value: 'hot', label: t('v60') + ' ' + t('hot') }, { value: 'iced', label: t('iced') }, { value: 'espresso', label: t('espresso') }]} />
          <div className="fields-grid">
            <InputField label={t('dose')} unit="g" dir="ltr" inputMode="decimal" value={recipe.dose} onChange={(event) => set('dose')(event.target.value)} />
            {method === 'espresso'
              ? <InputField label={t('yieldOut')} unit="g" dir="ltr" inputMode="decimal" value={recipe.yield} onChange={(event) => set('yield')(event.target.value)} />
              : <InputField label={t('hotWater')} unit="ml" dir="ltr" inputMode="numeric" value={recipe.water} onChange={(event) => set('water')(event.target.value)} />}
            {method === 'iced' && <InputField label={t('ice')} unit="g" dir="ltr" inputMode="numeric" value={recipe.ice} onChange={(event) => set('ice')(event.target.value)} />}
            <InputField label={t('temp')} unit="°C" dir="ltr" inputMode="numeric" value={recipe.temp} onChange={(event) => set('temp')(event.target.value)} />
            <InputField label={t('elapsed')} dir="ltr" value={recipe.time} onChange={(event) => set('time')(event.target.value)} />
            <InputField label={t('grindSetting')} dir="auto" value={recipe.grind} onChange={(event) => set('grind')(event.target.value)} />
          </div>
        </div>
      </Section>
      <CardsOutput cards={[card]} t={t} />
    </>
  )
}

function CardsOutput({ cards, t }: { cards: ShareCard[]; t: Translate }) {
  const [copied, setCopied] = useState(false)
  if (!cards.length) return null
  const text = shareText(cards, t('appName'))
  const dir = document.documentElement.dir === 'ltr' ? 'ltr' : 'rtl'
  const dark = document.documentElement.classList.contains('dark') || document.documentElement.dataset.theme === 'dark'

  async function shareAsText() {
    try {
      if (navigator.share) await navigator.share({ title: t('appName'), text })
      else {
        await navigator.clipboard.writeText(text)
        setCopied(true)
      }
    } catch {
      // The person closed the share sheet.
    }
  }

  async function shareAsImage(card: ShareCard) {
    const blob = await cardImage(card, { dir, appName: t('appName'), dark, scanHint: t('scanHint') })
    const file = new File([blob], 'coffee-recipe.png', { type: 'image/png' })
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: card.beanName })
        return
      }
    } catch {
      return
    }
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'coffee-recipe.png'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 2000)
  }

  return (
    <section className="share-output" aria-label={t('sharePreview')}>
      <ul className="share-cards">
        {cards.map((card, index) => {
          const flag = shownFlag(card.origin)
          return (
            <li key={index} className="share-card" style={{ '--i': index } as CSSProperties}>
              <span className="share-card-glow" aria-hidden="true" />
              <header>
                <span className="share-method">{card.method}</span>
                {!card.tried && <span className="meta-pill">{t('notTriedYet')}</span>}
              </header>
              <h2 dir="auto">{flag && <span aria-hidden="true">{flag} </span>}{card.beanName}</h2>
              <MetaPills items={[card.roaster, card.origin, card.process]} />
              {card.notes.length > 0 && <NoteTiles notes={card.notes.slice(0, 6)} t={t} compact />}
              <dl className="share-rows">
                {card.rows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd dir="ltr">{row.value}</dd></div>)}
              </dl>
              <footer>
                {card.rating ? <span className="vs-stars">{'★'.repeat(card.rating)}</span> : <span />}
                <button type="button" className="button button-quiet" onClick={() => void shareAsImage(card)}>
                  <ImageIcon size={18} aria-hidden="true" />{t('shareImage')}
                </button>
              </footer>
            </li>
          )
        })}
      </ul>
      <p className="field-hint">{t('shareImageHint')} <a className="text-action" href={paths.importRecipe}>{t('importRecipe')}</a></p>
      <div className="button-row">
        <button type="button" className="button button-primary flex-1" onClick={() => void shareAsText()}>
          <Share2 size={18} aria-hidden="true" />{t('shareText')}
        </button>
        <button type="button" className="button button-secondary" onClick={() => {
          // The clipboard is unavailable over plain http (a phone on the home network).
          void navigator.clipboard?.writeText(text).then(() => setCopied(true))
        }}>
          {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}{t(copied ? 'copied' : 'copyText')}
        </button>
      </div>
      <p className="field-hint"><GlassIcon tone="leaf" size="sm" emoji="🔒" /> {t('sharePrivacy')}</p>
    </section>
  )
}
