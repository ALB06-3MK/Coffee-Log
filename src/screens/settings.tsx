import catalogInfo from '../../public/catalog-info.json'
import { Download, Globe2, HardDrive, Moon, Smartphone, Sun, Upload } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { parseBackup } from '../backup'
import { localDate } from '../coffee'
import { PageHeading, Section, Segmented } from '../components'
import { exportBackup, restoreBackup } from '../db'
import type { Message, Translate } from '../i18n'
import type { Backup, Preferences } from '../models'

export function SettingsScreen({ preferences, onChange, onStatus, t }: {
  preferences: Preferences
  onChange: (change: Partial<Omit<Preferences, 'id'>>) => void
  onStatus: (message: Message) => void
  t: Translate
}) {
  const upload = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Backup>()
  const [busy, setBusy] = useState(false)

  async function downloadBackup() {
    if (busy) return
    setBusy(true)
    try {
      const backup = await exportBackup()
      const payload = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(payload)
      const link = document.createElement('a')
      link.href = url
      link.download = 'coffee-log-' + localDate() + '.json'
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      onStatus('backupExported')
    } catch {
      onStatus('saveFailed')
    } finally {
      setBusy(false)
    }
  }

  async function chooseBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      setPending(parseBackup(await file.text()))
    } catch {
      onStatus('invalidBackup')
    } finally {
      setBusy(false)
    }
  }

  async function replaceLocalData() {
    if (!pending || busy) return
    setBusy(true)
    try {
      await restoreBackup(pending)
      setPending(undefined)
      onStatus('restored')
    } catch {
      setPending(undefined)
      onStatus('saveFailed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page-stack narrow-page">
      <PageHeading title={t('settings')} />
      <Section title={t('appearance')} icon={<Sun size={20} />}>
        <p className="section-intro">{t('appearanceHint')}</p>
        <Segmented label={t('appearance')} value={preferences.theme} onChange={(theme) => onChange({ theme })}
          options={[
            { value: 'system', label: t('themeSystem') },
            { value: 'light', label: t('themeLight'), icon: <Sun size={17} /> },
            { value: 'dark', label: t('themeDark'), icon: <Moon size={17} /> },
          ]} />
      </Section>

      <Section title={t('language')} icon={<Globe2 size={20} />}>
        <p className="section-intro">{t('languageHint')}</p>
        <Segmented label={t('language')} value={preferences.locale} onChange={(locale) => onChange({ locale })}
          options={[{ value: 'ar', label: 'العربية' }, { value: 'en', label: 'English' }]} />
      </Section>

      <Section title={t('backup')} icon={<HardDrive size={20} />}>
        <p className="section-intro">{t('backupHint')}</p>
        <div className="button-row">
          <button type="button" className="button button-primary" disabled={busy} onClick={() => void downloadBackup()}>
            <Download size={18} aria-hidden="true" />{t('exportBackup')}
          </button>
          <button type="button" className="button button-secondary" disabled={busy} onClick={() => upload.current?.click()}>
            <Upload size={18} aria-hidden="true" />{t('importBackup')}
          </button>
          <input type="file" accept=".json,application/json" hidden ref={upload} onChange={chooseBackup}
            aria-label={t('importBackup')} />
        </div>
      </Section>

      <Section title={t('catalogSnapshot')}>
        <p><time>{catalogInfo.date}</time> · v{catalogInfo.version}</p>
        <a className="button button-secondary" href="/docs/reference-data.md" target="_blank" rel="noreferrer">{t('catalogUpdate')}</a>
      </Section>
      <Section title={t('installTitle')} icon={<Smartphone size={20} />}>
        <p className="muted">{t('installHint')}</p>
      </Section>

      {pending && (
        <RestoreDialog backup={pending} busy={busy} onCancel={() => setPending(undefined)}
          onConfirm={() => void replaceLocalData()} t={t} />
      )}
    </div>
  )
}

function RestoreDialog({ backup, busy, onCancel, onConfirm, t }: {
  backup: Backup; busy: boolean; onCancel: () => void; onConfirm: () => void; t: Translate
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog ref={dialogRef} className="restore-dialog"
      aria-labelledby={titleId} aria-describedby={descriptionId}
      onCancel={(event) => { event.preventDefault(); if (!busy) onCancel() }}>
      <h2 id={titleId}>{t('restoreTitle')}</h2>
      <p id={descriptionId}>{t('restoreHint')}</p>
      <dl className="metrics-grid">
        <div><dt>{t('beans')}</dt><dd>{backup.beans.length}</dd></div>
        <div><dt>{t('grinders')}</dt><dd>{backup.grinders.length}</dd></div>
        <div><dt>{t('recentBrews')}</dt><dd>{backup.brews.length}</dd></div>
      </dl>
      <div className="button-row">
        <button type="button" className="button button-secondary" disabled={busy} onClick={onCancel}>{t('cancel')}</button>
        <button type="button" className="button button-primary" disabled={busy} onClick={onConfirm}>
          {t(busy ? 'saving' : 'confirmRestore')}
        </button>
      </div>
    </dialog>
  )
}
