import { useId, useState } from 'react'
import { InputField } from './components'
import type { ReferenceBean } from './models'
import { referenceSuggestions } from './reference-beans'
import type { ReferenceField } from './reference-beans'
import './reference-field.css'

export function ReferenceBeanField({ field, label, suggestionLabel, value, references, required, onChange, onPick }: {
  field: ReferenceField
  label: string
  suggestionLabel: string
  value: string
  references: readonly ReferenceBean[]
  required?: boolean
  onChange: (value: string) => void
  onPick: (bean: ReferenceBean) => void
}) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  const matches = open ? referenceSuggestions(references, field, value) : []
  return (
    <div className="reference-field"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && matches.length) {
          event.preventDefault()
          event.currentTarget.querySelector('input')?.focus()
          setOpen(false)
        }
      }}>
      <InputField label={label} dir="auto" required={required} value={value}
        autoComplete="off" aria-controls={matches.length ? listId : undefined}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onChange={(event) => { onChange(event.target.value); setOpen(true) }}
        onKeyDown={(event) => {
          const first = event.currentTarget.closest('.reference-field')?.querySelector('button')
          if (event.key === 'ArrowDown' && first) {
            event.preventDefault()
            first.focus()
          }
        }} />
      {matches.length > 0 && (
        <ul className="reference-options" aria-label={suggestionLabel} id={listId}>
          {matches.map((bean) => (
            <li key={bean.sourceUrl}>
              <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={(event) => {
                onPick(bean)
                event.currentTarget.closest('.reference-field')?.querySelector('input')?.focus()
                setOpen(false)
              }}>
                <strong dir="auto">{bean[field]}</strong>
                <span dir="auto">{[bean.roaster, bean.name, bean.origin].filter((text) => text !== bean[field]).join(' — ')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
