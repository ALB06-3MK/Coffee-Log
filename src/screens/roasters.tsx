import { useMemo, useState } from 'react'
import { InputField, PageHeading } from '../components'
import type { Translate } from '../i18n'
import type { ReferenceBean } from '../models'
import { searchText } from '../reference-beans'
import { VirtualList } from '../virtual-list'
import { paths } from '../routes'

type Row = { bean?: ReferenceBean; label: string; hint: string; href: string; search: string }
const rowHeight = 84
const viewport = 420

function CatalogList({ rows, t }: { rows: Row[]; t: Translate }) {
  const [top, setTop] = useState(0)
  const start = Math.max(0, Math.floor(top / rowHeight) - 3)
  return <div style={{ maxHeight: viewport, overflowY: 'auto' }} tabIndex={0} aria-label={t('roasters')}
    onScroll={event => setTop(event.currentTarget.scrollTop)}>
    <ul style={{ height: rows.length * rowHeight, position: 'relative' }}>
      {rows.slice(start, start + 12).map((row, index) => <li key={row.href}
        aria-posinset={start + index + 1} aria-setsize={rows.length}
        style={{ position: 'absolute', insetInline: 0, top: (start + index) * rowHeight, height: rowHeight }}>
        <a className="panel flex h-full flex-col justify-center px-4" href={row.href}>
          <strong className="truncate" dir="auto">{row.label}</strong><small className="truncate">{row.hint}</small>
        </a>
      </li>)}
    </ul>
  </div>
}

export function Roasters({ references, roaster, t }: { references: readonly ReferenceBean[]; roaster?: string; t: Translate }) {
  const [query, setQuery] = useState('')
  const rows = useMemo<Row[]>(() => {
    const groups = new Map<string, ReferenceBean[]>()
    for (const bean of references) {
      const id = searchText(bean.roaster)
      const group = groups.get(id)
      if (group) group.push(bean)
      else groups.set(id, [bean])
    }
    if (roaster) return (groups.get(roaster) ?? []).map(bean => ({
      bean, label: bean.name, hint: [bean.origin, bean.weightsG?.length ? bean.weightsG.join(' / ') + ' ' + t('grams') : '', t('catalogAdd')].filter(Boolean).join(' · '),
      href: paths.addFromCatalog(bean.sourceUrl), search: searchText([bean.name, bean.origin, bean.variety, bean.process].join(' ')),
    }))
    return Array.from(groups, ([id, beans]) => ({
      label: beans[0]!.roaster, hint: t('beans') + ' · ' + beans.length, href: paths.roaster(id),
      search: searchText(beans[0]!.roaster + ' ' + (beans.find(b => b.roasterEn)?.roasterEn ?? '')),
    })).sort((a,b) => a.label.localeCompare(b.label, 'ar'))
  }, [references, roaster, t])
  const term = searchText(query)
  const filtered = rows.filter(row => row.search.includes(term))
  const title = roaster ? references.find(bean => searchText(bean.roaster) === roaster)?.roaster : undefined
  return <div className="page-stack">
    {roaster && <a className="button button-secondary" href={paths.roasters}>{t('roasters')}</a>}
    <PageHeading title={title ?? t('roasters')} />
    <InputField label={t('catalogSearch')} type="search" value={query} onChange={e => setQuery(e.target.value)} />
    {filtered.length && roaster ? <VirtualList items={filtered} id={row => row.href} estimate={180}
      label={title ?? t('beans')} className="grid gap-3" render={row =>
        <a href={row.href} className="panel block p-4 text-start">
          <h2 className="border-b border-current/20 pb-2 text-xl font-bold leading-relaxed"><bdi>{row.label}</bdi></h2>
          <dl className="mt-2 grid gap-1">
            {row.bean?.tastingNotes?.length ? <div><dt className="inline font-bold">{t('catalogTasting')} </dt>
              <dd className="inline">{row.bean.tastingNotes.join(t('catalogNotesSeparator'))}</dd></div> : null}
            {row.bean?.process && <div><dt className="inline font-bold">{t('process')} </dt><dd className="inline">{row.bean.process}</dd></div>}
            {row.bean?.body && <div><dt className="inline font-bold">{t('body')} </dt><dd className="inline">{row.bean.body}</dd></div>}
          </dl>
          <small className="mt-2 block">{row.hint}</small>
        </a>} /> : filtered.length ? <CatalogList key={term} rows={filtered} t={t} /> :
      <p>{t('catalogEmpty')} <a href={paths.addBean}>{t('addBean')}</a></p>}
  </div>
}
