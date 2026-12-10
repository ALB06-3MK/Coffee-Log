import { Star } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { setFavorite } from './db'
import { noteVisual } from './flavor-icons'
import type { Translate } from './i18n'
import type { Bean, Brew } from './models'
import { paths } from './routes'

/** Default name: roaster and bean, as the user sees them. */
export function defaultFavoriteName(bean: Bean | undefined, t: Translate) {
  const name = [bean?.roaster, bean?.name].filter(Boolean).join(' — ')
  return (name || t('missingRecord')).slice(0, 60)
}

function methodShort(brew: Brew, t: Translate) {
  return brew.method === 'espresso' ? t('espresso') : t('v60') + ' ' + t(brew.mode)
}

/** The emoji of the bean's first tasting note, so each shortcut is easy to tell apart. */
function favoriteEmoji(brew: Brew, bean: Bean | undefined) {
  const note = bean?.bagNotes?.[0] ?? bean?.bagTags[0] ?? brew.flavors[0]
  return note ? noteVisual(note).emoji : '☕'
}

export function StarButton({ brew, bean, t }: { brew: Brew; bean?: Bean; t: Translate }) {
  const [naming, setNaming] = useState(false)
  const starred = Boolean(brew.favorite)
  return (
    <>
      <button type="button" className="star-button" aria-pressed={starred}
        aria-label={t(starred ? 'unstarRecipe' : 'starRecipe')} title={t(starred ? 'unstarRecipe' : 'starRecipe')}
        onClick={() => starred ? void setFavorite(brew.id, undefined) : setNaming(true)}>
        <Star size={20} aria-hidden="true" fill={starred ? 'currentColor' : 'none'} />
      </button>
      {naming && <NameSheet initial={defaultFavoriteName(bean, t)} t={t} onClose={() => setNaming(false)}
        onSave={(name) => { setNaming(false); void setFavorite(brew.id, { name }) }} />}
    </>
  )
}

export function RenameFavorite({ brew, t }: { brew: Brew; t: Translate }) {
  const [open, setOpen] = useState(false)
  if (!brew.favorite) return null
  return (
    <>
      <button type="button" className="button button-quiet" onClick={() => setOpen(true)}>{t('renameRecipe')}</button>
      {open && <NameSheet initial={brew.favorite.name} t={t} onClose={() => setOpen(false)}
        onSave={(name) => { setOpen(false); void setFavorite(brew.id, { name }) }} />}
    </>
  )
}

function NameSheet({ initial, onSave, onClose, t }: { initial: string; onSave: (name: string) => void; onClose: () => void; t: Translate }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState(initial)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  const clean = name.trim().slice(0, 60)
  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="favorite-title" onCancel={(event) => { event.preventDefault(); onClose() }}>
      <span className="sheet-grip" aria-hidden="true" />
      <form className="sheet-body" onSubmit={(event) => { event.preventDefault(); if (clean) onSave(clean) }}>
        <div className="sheet-title">
          <span className="advice-emoji" aria-hidden="true">⭐</span>
          <div><h2 id="favorite-title">{t('starRecipe')}</h2><p>{t('nameRecipeHint')}</p></div>
        </div>
        <label className="field">
          <span className="field-label">{t('recipeName')}</span>
          <input className="input" dir="auto" maxLength={60} value={name} autoFocus
            onFocus={(event) => event.target.select()} onChange={(event) => setName(event.target.value)} />
        </label>
        <div className="button-row">
          <button type="submit" className="button button-primary flex-1" disabled={!clean}>{t('saveStar')}</button>
          <button type="button" className="button button-secondary" onClick={onClose}>{t('cancel')}</button>
        </div>
      </form>
    </dialog>
  )
}

export function FavoriteRecipes({ brews, beans, t }: { brews: readonly Brew[]; beans: readonly Bean[]; t: Translate }) {
  const favorites = brews.filter((brew) => brew.favorite)
  if (!favorites.length) return null
  return (
    <section className="favorites" aria-labelledby="favorites-title">
      <h2 id="favorites-title"><Star size={18} aria-hidden="true" fill="currentColor" />{t('myRecipes')}</h2>
      <ul>
        {favorites.map((brew, index) => {
          const bean = beans.find((item) => item.id === brew.beanId)
          return (
            <li key={brew.id} style={{ '--i': index } as CSSProperties}>
              <a href={paths.brew(brew.id)}>
                <span className="favorite-emoji" aria-hidden="true">{favoriteEmoji(brew, bean)}</span>
                <strong dir="auto">{brew.favorite!.name}</strong>
                <small>{methodShort(brew, t)}</small>
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
