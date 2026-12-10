import { Check, ChevronDown, Minus, Plus } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Translate } from './i18n'

const itemHeight = 44

export type WheelColumn = {
  label: string
  values: readonly number[]
  value: number
  unit?: string
  format?: (value: number) => string
}

export function numberRange(from: number, to: number, step = 1) {
  const values: number[] = []
  for (let value = from; value <= to + 1e-9; value += step) values.push(Number(value.toFixed(2)))
  return values
}

/** Adds an out-of-range saved value so editing never silently changes it. */
export function withValue(values: readonly number[], value: number) {
  return !Number.isFinite(value) || values.includes(value) ? values : [...values, value].sort((a, b) => a - b)
}

function Wheel({ column, onPick }: { column: WheelColumn; onPick: (value: number) => void }) {
  const list = useRef<HTMLDivElement>(null)
  const settle = useRef(0)
  const index = Math.max(0, column.values.indexOf(column.value))
  useEffect(() => {
    list.current?.scrollTo({ top: index * itemHeight })
    // Scroll only when the wheel opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="wheel" role="listbox" aria-label={column.label} tabIndex={0}
      onKeyDown={(event) => {
        const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
        if (!step) return
        event.preventDefault()
        const next = column.values[Math.min(column.values.length - 1, Math.max(0, index + step))]
        if (next !== undefined) {
          onPick(next)
          list.current?.scrollTo({ top: column.values.indexOf(next) * itemHeight, behavior: 'smooth' })
        }
      }}>
      <div ref={list} className="wheel-scroll" onScroll={(event) => {
        const top = event.currentTarget.scrollTop
        window.clearTimeout(settle.current)
        settle.current = window.setTimeout(() => {
          const value = column.values[Math.round(top / itemHeight)]
          if (value !== undefined && value !== column.value) onPick(value)
        }, 70)
      }}>
        {column.values.map((value, position) => (
          <button key={value} type="button" role="option" aria-selected={value === column.value} tabIndex={-1}
            className="wheel-item" data-distance={Math.min(3, Math.abs(position - index))}
            onClick={() => list.current?.scrollTo({ top: position * itemHeight, behavior: 'smooth' })}>
            {column.format ? column.format(value) : value}
          </button>
        ))}
      </div>
      {column.unit && <span className="wheel-unit" aria-hidden="true">{column.unit}</span>}
    </div>
  )
}

/** iPhone-style scroll wheel: a field that opens a sheet with one wheel per column. */
export function WheelField({ label, display, columns, onChange, hint, t }: {
  label: ReactNode
  display: ReactNode
  columns: WheelColumn[]
  onChange: (values: number[]) => void
  hint?: ReactNode
  t: Translate
}) {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const element = dialog.current
    if (open) element?.showModal()
    return () => element?.close()
  }, [open])
  const values = columns.map(column => column.value)
  return (
    <div className="field">
      <span className="field-label" id={id}>{label}</span>
      <button type="button" className="wheel-trigger" aria-labelledby={id} aria-haspopup="dialog"
        onClick={() => setOpen(true)}>
        <span dir="ltr">{display}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      {hint && <span className="field-hint">{hint}</span>}
      {open && (
        <dialog ref={dialog} className="sheet wheel-sheet" aria-labelledby={id}
          onCancel={(event) => { event.preventDefault(); setOpen(false) }}
          onClick={(event) => { if (event.target === event.currentTarget) setOpen(false) }}>
          <span className="sheet-grip" aria-hidden="true" />
          <div className="sheet-body">
            <div className="sheet-title">
              <h2 className="flex-1">{label}</h2>
              <button type="button" className="button button-primary" onClick={() => { onChange(values); setOpen(false) }}>
                <Check size={18} aria-hidden="true" />{t('done')}
              </button>
            </div>
            <div className="wheels" dir="ltr">
              <span className="wheel-band" aria-hidden="true" />
              {columns.map((column, position) => (
                <Wheel key={column.label} column={column}
                  onPick={(value) => onChange(values.map((current, i) => i === position ? value : current))} />
              ))}
            </div>
          </div>
        </dialog>
      )}
    </div>
  )
}

/** A typed number with quick −/+ buttons on either side. */
export function StepField({ label, unit, value, step, onChange, hint, min = 0 }: {
  label: ReactNode; unit: string; value: string; step: number; onChange: (value: string) => void
  hint?: ReactNode; min?: number
}) {
  const id = useId()
  const bump = (delta: number) => onChange(String(Math.max(min, (Number(value) || 0) + delta)))
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="step-field" dir="ltr">
        <button type="button" aria-label={'−' + step + ' ' + unit} onClick={() => bump(-step)}><Minus size={18} /></button>
        <span className="step-input">
          <input id={id} type="number" inputMode="numeric" min={min} value={value}
            onChange={(event) => onChange(event.target.value)} />
          <span className="step-unit">{unit}</span>
        </span>
        <button type="button" aria-label={'+' + step + ' ' + unit} onClick={() => bump(step)}><Plus size={18} /></button>
      </div>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  )
}
