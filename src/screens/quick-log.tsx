import { newId } from '../id'
import { useRef, useState } from 'react'
import { InputField } from '../components'
import { saveBrew } from '../db'
import type { Translate } from '../i18n'
import type { Brew } from '../models'
import { quickBrew } from '../quick-log'
import { navigate, paths } from '../routes'

export function QuickLog({ brew, t }: { brew: Brew; t: Translate }) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [dose, setDose] = useState(String(brew.doseG))
  const [grind, setGrind] = useState(brew.grindSetting)
  const [temp, setTemp] = useState(String(brew.temperatureC))
  const busy = useRef(false)
  async function log() {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    setFailed(false)
    try {
      const entry = quickBrew(brew, editing ? { doseG: Number(dose), grindSetting: grind, temperatureC: Number(temp) } : brew,
        newId(), new Date().toISOString())
      const { brewSchema } = await import('../models')
      await saveBrew(brewSchema.parse(entry))
      navigate(paths.brew(entry.id))
    } catch {
      setFailed(true)
    } finally {
      busy.current = false
      setSaving(false)
    }
  }
  return <form className="quick-log" onSubmit={event => { event.preventDefault(); void log() }}>
    {editing && <div className="fields-grid">
      <InputField label={t('dose')} unit={t('grams')} type="number" min="0.01" step="any" required value={dose} onChange={e => setDose(e.target.value)} />
      <InputField label={t('grindSetting')} required value={grind} onChange={e => setGrind(e.target.value)} />
      <InputField label={t('temp')} unit={t('celsius')} type="number" min="0.01" step="any" required value={temp} onChange={e => setTemp(e.target.value)} />
    </div>}
    <div className="button-row">
      <button className="button button-secondary" disabled={saving}>{t('quickAgain')}</button>
      <button type="button" className="button button-quiet" aria-expanded={editing} onClick={() => setEditing(!editing)}>{t('quickAdjust')}</button>
    </div>
    {failed && <p role="alert">{t('saveFailed')}</p>}
  </form>
}
