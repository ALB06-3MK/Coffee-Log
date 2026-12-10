import { ExternalLink, Plus, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { roasterId, roasterInitial, roasterLabel, startsWithTerm } from '../catalog-labels'
import { EmptyState, GlassIcon, MetaPills, MixedText, NoteTiles, PageHeading, SearchField } from '../components'
import { shownFlag } from '../flavor-icons'
import type { Translate } from '../i18n'
import type { ReferenceBean } from '../models'
import { searchText } from '../reference-beans'
import { VirtualList } from '../virtual-list'
import { paths } from '../routes'
import { BeanTabs } from './collections'

type RoasterRow = { id: string; label: string; other: string; count: number; search: string }
const tones = ['cherry', 'leaf', 'honey', 'plum', 'roast'] as const

function RoasterTile({ row, t }: { row: RoasterRow; t: Translate }) {
  const tone = tones[[...row.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % tones.length]
  return (
    <a className="roaster-tile" href={paths.roaster(row.id)}>
      <GlassIcon tone={tone}><span className="monogram">{roasterInitial(row.label)}</span></GlassIcon>
      <span className="min-w-0">
        <strong dir="auto">{row.label}</strong>
        <small>{row.count} {t('beansCount')}</small>
      </span>
    </a>
  )
}

export function Roasters({ references, roaster, t }: { references: readonly ReferenceBean[]; roaster?: string; t: Translate }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<ReferenceBean>()
  const groups = useMemo(() => {
    const map = new Map<string, ReferenceBean[]>()
    for (const bean of references) {
      const id = roasterId(bean)
      const group = map.get(id)
      if (group) group.push(bean)
      else map.set(id, [bean])
    }
    return map
  }, [references])
  const roasterRows = useMemo<RoasterRow[]>(() => Array.from(groups, ([id, beans]) => {
    const named = beans.find(b => b.roasterEn) ?? beans[0]!
    const label = roasterLabel(named)
    return { id, label, other: named.roaster, count: beans.length, search: searchText(label + ' ' + named.roaster) }
  }).sort((a, b) => a.label.localeCompare(b.label, 'en')), [groups])
  const term = searchText(query)

  if (roaster) {
    const beans = groups.get(roaster) ?? []
    const row = roasterRows.find(item => item.id === roaster)
    const shown = beans.filter(bean => [bean.name, bean.origin, bean.region, bean.process, ...(bean.tastingNotes ?? [])].some(text => startsWithTerm(text ?? '', term)))
    return <div className="page-stack">
      <BeanTabs active="roasters" t={t} />
      <a className="button button-secondary" href={paths.roasters}>{t('allRoasters')}</a>
      <PageHeading title={row?.label ?? t('roasters')} subtitle={row && row.other !== row.label ? row.other : undefined} />
      <SearchField label={t('searchBeans')} value={query} onChange={setQuery} />
      {shown.length ? <VirtualList items={shown} id={bean => bean.sourceUrl} estimate={200} label={row?.label ?? t('beans')}
        className="grid gap-3" render={bean => <CatalogCard bean={bean} onOpen={() => setOpen(bean)} t={t} />} />
        : <p className="muted">{t('catalogEmpty')}</p>}
      {open && <BeanSheet bean={open} onClose={() => setOpen(undefined)} t={t} />}
    </div>
  }

  const filtered = roasterRows.filter(row => startsWithTerm(row.label, term) || startsWithTerm(row.other, term))
  return <div className="page-stack">
    <PageHeading title={t('beans')} subtitle={t('roastersSubtitle')} />
    <BeanTabs active="roasters" t={t} />
    <SearchField label={t('catalogSearch')} value={query} onChange={setQuery} />
    {!filtered.length ? <EmptyState title={t('catalogEmpty')} description="" icon={<span aria-hidden="true">🔍</span>}
      action={<a className="button button-secondary" href={paths.addBean}><Plus size={18} />{t('addBean')}</a>} />
      : filtered.length > 200
        ? <VirtualList items={filtered} id={row => row.id} estimate={84} label={t('roasters')} className="grid gap-2"
            render={row => <RoasterTile row={row} t={t} />} />
        : <ul className="roaster-grid">{filtered.map(row => <li key={row.id}><RoasterTile row={row} t={t} /></li>)}</ul>}
  </div>
}

function CatalogCard({ bean, onOpen, t }: { bean: ReferenceBean; onOpen: () => void; t: Translate }) {
  const flag = shownFlag(bean.origin)
  return (
    <button type="button" className="panel catalog-card" onClick={onOpen}>
      <header>
        {flag ? <span className="flag" aria-hidden="true">{flag}</span> : <GlassIcon tone="roast" size="sm" emoji="🫘" />}
        <span className="min-w-0">
          <h2 dir="auto">{bean.name}</h2>
          <MetaPills items={bean.origin || bean.region || bean.process ? [bean.origin, bean.region, bean.process] : [t('originUnknown')]} />
        </span>
      </header>
      {!!bean.tastingNotes?.length && <NoteTiles notes={bean.tastingNotes.slice(0, 6)} t={t} compact />}
    </button>
  )
}

function BeanSheet({ bean, onClose, t }: { bean: ReferenceBean; onClose: () => void; t: Translate }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  const flag = shownFlag(bean.origin)
  const facts = ([
    ['origin', bean.origin], ['region', bean.region], ['variety', bean.variety], ['process', bean.process],
    ['body', bean.body], ['roast', bean.roast ? t(bean.roast) : undefined],
    ['bagSize', bean.weightsG?.length ? bean.weightsG.map(w => w + ' ' + t('grams')).join(' / ') : undefined],
  ] as const).filter(([, value]) => value)
  return (
    <dialog ref={dialog} className="sheet" aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <span className="sheet-grip" aria-hidden="true" />
      <div className="sheet-body">
        <div className="sheet-title">
          {flag ? <span className="flag" aria-hidden="true">{flag}</span> : <GlassIcon tone="roast" size="lg" emoji="🫘" />}
          <div className="min-w-0 flex-1">
            <h2 id={titleId} dir="auto">{bean.name}</h2>
            <MetaPills items={[roasterLabel(bean), bean.origin]} />
          </div>
          <button type="button" className="button button-quiet icon-button" aria-label={t('close')} onClick={onClose}><X size={20} /></button>
        </div>
        {!!bean.tastingNotes?.length && <section>
          <h3>{t('catalogTasting')}</h3>
          <NoteTiles notes={bean.tastingNotes} t={t} />
        </section>}
        {facts.length > 0 && <dl className="bean-facts">
          {facts.map(([key, value]) => <div key={key}><dt>{t(key)}</dt><dd><MixedText text={value} /></dd></div>)}
        </dl>}
        <div className="button-row">
          <a className="button button-primary flex-1" href={paths.addFromCatalog(bean.sourceUrl)}><Plus size={18} />{t('catalogAdd')}</a>
          <a className="button button-secondary" href={bean.sourceUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={17} />{t('recipeSource')}
          </a>
        </div>
      </div>
    </dialog>
  )
}
