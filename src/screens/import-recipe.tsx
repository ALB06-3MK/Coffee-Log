import { Camera, Check, ImagePlus } from 'lucide-react'
import { useCallback, useState } from 'react'
import { QrCamera } from '../qr-camera'
import { MetaPills, NoteTiles, PageHeading } from '../components'
import { saveBean } from '../db'
import { formatTime } from '../i18n'
import type { Translate } from '../i18n'
import { newId } from '../id'
import type { Bean, Brew, Grinder } from '../models'
import { beanFromRecipe, draftFromRecipe, matchingBean, readRecipeImage, setImportedDraft } from '../recipe-code'
import type { SharedRecipe } from '../recipe-code'
import { navigate, paths } from '../routes'

export function ImportRecipe({ beans, grinders, brews, t }: {
  beans: Bean[]; grinders: Grinder[]; brews: readonly Brew[]; t: Translate
}) {
  const [recipe, setRecipe] = useState<SharedRecipe>()
  const [state, setState] = useState<'idle' | 'reading' | 'failed' | 'saveFailed'>('idle')
  const [saving, setSaving] = useState(false)
  const [camera, setCamera] = useState(false)
  const found = useCallback((shared: SharedRecipe) => { setCamera(false); setState('idle'); setRecipe(shared) }, [])

  async function pick(file: File | undefined) {
    if (!file) return
    setRecipe(undefined)
    setState('reading')
    try {
      const found = await readRecipeImage(file)
      setRecipe(found)
      setState(found ? 'idle' : 'failed')
    } catch {
      setState('failed')
    }
  }

  async function use(shared: SharedRecipe) {
    setSaving(true)
    try {
      let bean = matchingBean(shared, beans)
      if (!bean) {
        bean = beanFromRecipe(shared, newId(), new Date().toISOString(), t('unknownOrigin'))
        await saveBean(bean)
      }
      const grinderId = brews[0]?.grinderId ?? grinders[0]?.id ?? ''
      const note = shared.grind ? t('friendGrind') + ' ' + shared.grind : ''
      setImportedDraft(draftFromRecipe(shared, bean.id, grinderId, note))
      navigate(paths.importedBrew)
    } catch {
      setState('saveFailed')
    } finally {
      setSaving(false)
    }
  }

  const rows = recipe ? [
    [t('dose'), recipe.doseG + ' g'],
    recipe.yieldG && [t('yieldOut'), recipe.yieldG + ' g'],
    recipe.waterMl && [t('hotWater'), recipe.waterMl + ' ml'],
    recipe.iceG && [t('ice'), recipe.iceG + ' g'],
    [t('temp'), recipe.temperatureC + ' °C'],
    recipe.timeSec && [t('elapsed'), formatTime(recipe.timeSec)],
    recipe.poursMl && [t('pours'), recipe.poursMl.join(' + ') + ' ml'],
    recipe.grind && [t('grindSetting'), recipe.grind],
  ].filter((row): row is string[] => Boolean(row)) : []

  return (
    <div className="page-stack narrow-page">
      <PageHeading title={t('importRecipe')} subtitle={t('importIntro')} />
      {camera && <QrCamera onFound={found} onClose={() => setCamera(false)} t={t} />}
      <button type="button" className="button button-primary import-camera" onClick={() => { setRecipe(undefined); setCamera(true) }}>
        <Camera size={22} aria-hidden="true" />{t('scanCamera')}
      </button>
      <label className="import-drop">
        <ImagePlus size={34} aria-hidden="true" />
        <strong>{t(state === 'reading' ? 'readingImage' : 'pickImage')}</strong>
        <input type="file" accept="image/*" className="sr-only"
          onChange={(event) => { void pick(event.target.files?.[0]); event.target.value = '' }} />
      </label>
      {(state === 'failed' || state === 'saveFailed') && (
        <p className="panel form-section" role="alert">{t(state === 'failed' ? 'noRecipeInImage' : 'saveFailed')}</p>
      )}
      {recipe && (
        <article className="share-card">
          <span className="share-method">
            {recipe.method === 'espresso' ? t('espresso') : t('v60') + ' ' + t(recipe.method)}
          </span>
          <h2 dir="auto">{recipe.bean.name}</h2>
          <MetaPills items={[recipe.bean.roaster, recipe.bean.origin, recipe.bean.process]} />
          {recipe.bean.notes.length > 0 && <NoteTiles notes={recipe.bean.notes} t={t} compact />}
          <dl className="share-rows">
            {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd dir="ltr">{value}</dd></div>)}
          </dl>
          {!matchingBean(recipe, beans) && <p className="field-hint">{t('beanWillBeAdded')}</p>}
          {grinders.length ? (
            <button type="button" className="button button-primary" disabled={saving} onClick={() => void use(recipe)}>
              <Check size={18} aria-hidden="true" />{t('useRecipe')}
            </button>
          ) : (
            <a className="button button-primary" href={paths.addGrinder}>{t('addGrinderFirst')}</a>
          )}
        </article>
      )}
    </div>
  )
}
