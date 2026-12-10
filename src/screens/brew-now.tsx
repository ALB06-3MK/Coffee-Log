import { Check, Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { distributePours } from '../coffee'
import { GlassIcon, PageHeading } from '../components'
import { numberRange, StepField, WheelField, withValue } from '../wheel-picker'
import { PoursEditor } from './brew-form'
import { brewWindow, coffee } from '../config'
import { formatTime } from '../i18n'
import type { Translate } from '../i18n'
import { EspressoArt, IcedArt, V60Art } from '../illustrations'
import { paths } from '../routes'

type Kind = 'hot' | 'iced' | 'espresso'
type Phase = 'setup' | 'countdown' | 'running' | 'done'

/** Where a finished brew lands against the target window for its method. */
export function timeVerdict(kind: Kind, seconds: number) {
  const [min, max] = brewWindow[kind]
  return seconds < min ? 'fast' : seconds > max ? 'slow' : 'onTarget'
}

/** Elapsed seconds from clock timestamps, so the timer stays right when the phone is locked. */
export function elapsedSeconds(startedAt: number, pausedMs: number, now: number) {
  return Math.max(0, Math.floor((now - startedAt - pausedMs) / 1000))
}

function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined
    let cancelled = false
    navigator.wakeLock.request('screen').then((sentinel) => {
      if (cancelled) void sentinel.release()
      else lock = sentinel
    }).catch(() => undefined)
    return () => {
      cancelled = true
      void lock?.release()
    }
  }, [active])
}

export function BrewNow({ t }: { t: Translate }) {
  const [kind, setKind] = useState<Kind>('hot')
  const [pourLists, setPourLists] = useState({ hot: distributePours(300, 4), iced: distributePours(200, 3) })
  const [ice, setIce] = useState('100')
  const [amounts, setAmounts] = useState({ hot: { dose: '20', liquid: '300' }, iced: { dose: '20', liquid: '200' }, espresso: { dose: String(coffee.espresso.doseG), liquid: String(coffee.espresso.doseG * 2) } })
  const amount = amounts[kind]
  const dose = Number(amount.dose)
  const liquid = Number(amount.liquid)
  // Iced V60 counts the ice in the ratio, like the brew form does.
  const total = liquid + (kind === 'iced' ? Number(ice) || 0 : 0)
  const ratio = dose > 0 && total > 0 ? '1:' + Number((total / dose).toFixed(1)) : '—'
  const [windowMin, windowMax] = brewWindow[kind]
  const windowText = kind === 'espresso' ? windowMin + '–' + windowMax + ' sec' : formatTime(windowMin) + '–' + formatTime(windowMax)
  const [useCountdown, setUseCountdown] = useState(true)
  const [phase, setPhase] = useState<Phase>('setup')
  const [count, setCount] = useState(3)
  const [startedAt, setStartedAt] = useState(0)
  const [pausedAt, setPausedAt] = useState<number>()
  const [pausedMs, setPausedMs] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [marks, setMarks] = useState<number[]>([])
  const [finalSeconds, setFinalSeconds] = useState(0)
  const pourList = kind === 'espresso' ? [] : pourLists[kind]
  const steps = kind === 'espresso' ? 1 : pourList.length
  const pourSum = pourList.reduce((sum, value) => sum + Number(value), 0)
  const poursValid = kind === 'espresso' || (pourSum === Number(amounts[kind].liquid) && pourList.every((value) => Number(value) > 0))
  useWakeLock(phase === 'countdown' || phase === 'running')

  useEffect(() => {
    if (phase !== 'countdown') return
    if (count === 0) {
      setStartedAt(Date.now())
      setNow(Date.now())
      setPhase('running')
      return
    }
    navigator.vibrate?.(60)
    const id = window.setTimeout(() => setCount((value) => value - 1), 1000)
    return () => window.clearTimeout(id)
  }, [phase, count])

  useEffect(() => {
    if (phase !== 'running' || pausedAt !== undefined) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [phase, pausedAt])

  const seconds = phase === 'done' ? finalSeconds : elapsedSeconds(startedAt, pausedMs + (pausedAt ? now - pausedAt : 0), now)
  const currentPour = Math.min(marks.length + 1, steps)

  function start() {
    setMarks([])
    setPausedMs(0)
    setPausedAt(undefined)
    if (useCountdown) {
      setCount(3)
      setPhase('countdown')
    } else {
      setStartedAt(Date.now())
      setNow(Date.now())
      setPhase('running')
    }
  }

  function togglePause() {
    const time = Date.now()
    if (pausedAt === undefined) setPausedAt(time)
    else {
      setPausedMs((value) => value + time - pausedAt)
      setPausedAt(undefined)
    }
    setNow(time)
  }

  function nextPour() {
    navigator.vibrate?.(40)
    setMarks((list) => [...list, seconds])
  }

  function finish() {
    setFinalSeconds(seconds)
    setPhase('done')
    navigator.vibrate?.([60, 60, 120])
  }

  if (phase === 'setup') {
    return (
      <div className="page-stack narrow-page brew-now">
        <PageHeading title={t('brewNow')} subtitle={t('brewNowIntro')} />
        <div className="panel form-section section-stack">
          <div className="method-cards" role="group" aria-label={t('method')}>
            {([
              ['hot', <V60Art key="a" />, t('v60'), t('hot')],
              ['iced', <IcedArt key="b" />, t('v60'), t('iced')],
              ['espresso', <EspressoArt key="c" />, t('espresso'), t('espressoShot')],
            ] as const).map(([value, art, label, note]) => (
              <button key={value} type="button" className="method-card" aria-pressed={kind === value} onClick={() => setKind(value)}>
                {art}<span>{label}<small className="block">{note}</small></span>
              </button>
            ))}
          </div>
          <WheelField label={t('dose')} t={t} display={(amount.dose || '—') + ' ' + t('grams')}
            columns={[{ label: t('dose'), unit: t('grams'), value: dose || 18,
              values: withValue(numberRange(1, 50, 0.5), dose || 18) }]}
            onChange={([value]) => setAmounts({ ...amounts, [kind]: { ...amount, dose: String(value) } })} />
          {kind === 'espresso' ? (
            <StepField label={t('yieldOut')} unit={t('grams')} step={1} value={amount.liquid}
              onChange={(value) => setAmounts({ ...amounts, espresso: { ...amount, liquid: value } })} />
          ) : (
            <>
              <StepField label={t('hotWater')} unit={t('milliliters')} step={10} value={amount.liquid}
                onChange={(value) => {
                  setAmounts({ ...amounts, [kind]: { ...amount, liquid: value } })
                  setPourLists({ ...pourLists, [kind]: distributePours(Number(value), pourList.length) })
                }} />
              {kind === 'iced' && <StepField label={t('ice')} unit={t('grams')} step={10} value={ice} onChange={setIce} />}
            </>
          )}
          <p className="brew-now-target">{t('ratio')} <bdi dir="ltr">{ratio}</bdi> · {t('targetTime')} <bdi dir="ltr">{windowText}</bdi></p>
          {kind !== 'espresso' && (
            <PoursEditor pours={pourList} hotWater={amount.liquid} t={t}
              onChange={(values) => setPourLists({ ...pourLists, [kind]: values })} />
          )}
          <label className="brew-now-row">
            <span className="field-label">{t('countdownFirst')}</span>
            <input type="checkbox" className="switch" checked={useCountdown} onChange={(event) => setUseCountdown(event.target.checked)} />
          </label>
        </div>
        <button type="button" className="button button-primary brew-now-start" disabled={!poursValid} onClick={start}>
          <Play size={22} aria-hidden="true" />{t('startTimer')}
        </button>
        <a className="button button-quiet" href={paths.newBrew}>{t('skipTimer')}</a>
      </div>
    )
  }

  if (phase === 'countdown') {
    return (
      <div className="brew-now-stage" role="timer" aria-live="assertive">
        <span key={count} className="countdown-number">{count || '☕'}</span>
        <p>{t('getReady')}</p>
        <button type="button" className="button button-quiet" onClick={() => setPhase('setup')}>{t('cancel')}</button>
      </div>
    )
  }

  const progress = Math.min(1, seconds / windowMax)
  const verdict = timeVerdict(kind, phase === 'done' ? finalSeconds : seconds)
  return (
    <div className="brew-now-stage" data-paused={pausedAt !== undefined || undefined} data-verdict={verdict}>
      <div className="timer-ring" style={{ '--p': progress } as CSSProperties}>
        <time role="timer" aria-live="off" dir="ltr">{formatTime(seconds)}</time>
        {phase === 'running' && kind !== 'espresso' && <span className="timer-step">{t('pour')} {currentPour} / {steps}</span>}
        {phase === 'done' && <span className="timer-step">{t('brewDone')}</span>}
        <span className="timer-target">{t('targetTime')} <bdi dir="ltr">{windowText}</bdi></span>
      </div>

      {kind !== 'espresso' && (
        <ol className="pour-dots" aria-label={t('pours')}>
          {Array.from({ length: steps }, (_, index) => (
            <li key={index} data-state={index < marks.length || phase === 'done' ? 'done' : index === marks.length ? 'now' : 'next'}>
              <span>{index + 1}</span>
              {marks[index] !== undefined && <small dir="ltr">{formatTime(marks[index])}</small>}
            </li>
          ))}
        </ol>
      )}

      {phase === 'running' ? (
        <div className="brew-now-controls">
          <button type="button" className="round-button" aria-label={t(pausedAt === undefined ? 'pause' : 'resume')} onClick={togglePause}>
            {pausedAt === undefined ? <Pause size={26} /> : <Play size={26} />}
          </button>
          {kind !== 'espresso' && marks.length < steps - 1 && (
            <button type="button" className="button button-secondary big" onClick={nextPour}>
              <SkipForward size={20} aria-hidden="true" />{t('nextPour')}
            </button>
          )}
          <button type="button" className="round-button finish" aria-label={t('finishBrew')} onClick={finish}><Check size={28} /></button>
        </div>
      ) : (
        <div className="brew-now-done">
          <GlassIcon tone={verdict === 'onTarget' ? 'leaf' : 'honey'} size="xl" emoji={verdict === 'onTarget' ? '🎯' : verdict === 'fast' ? '⚡' : '🐢'} />
          <div className="time-verdict" data-verdict={verdict}>
            <strong>{t(verdict === 'onTarget' ? 'timeOnTarget' : verdict === 'fast' ? 'timeFast' : 'timeSlow')}</strong>
            <p>{t(verdict === 'onTarget' ? 'timeOnTargetHint' : verdict === 'fast' ? (kind === 'espresso' ? 'timeFastEspresso' : 'timeFastV60') : (kind === 'espresso' ? 'timeSlowEspresso' : 'timeSlowV60'))}</p>
          </div>
          <a className="button button-primary" href={paths.newBrewWithTime(finalSeconds, kind, dose || undefined, liquid || undefined, kind === 'espresso' ? undefined : pourList.map(Number), kind === 'iced' ? Number(ice) || undefined : undefined)}>{t('logThisBrew')}</a>
          <button type="button" className="button button-secondary" onClick={() => setPhase('setup')}>
            <RotateCcw size={18} aria-hidden="true" />{t('brewAgain')}
          </button>
        </div>
      )}
    </div>
  )
}
