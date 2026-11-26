import { useState, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'

export function PrintAction({ label, content }: { label: string; content: () => ReactNode }) {
  const [printing, setPrinting] = useState(false)
  function print() {
    flushSync(() => setPrinting(true))
    window.addEventListener('afterprint', () => setPrinting(false), { once: true })
    window.print()
  }
  return <>
    <button type="button" className="button button-secondary" onClick={print}>{label}</button>
    {printing && createPortal(<article className="print-document">{content()}</article>, document.body)}
  </>
}
