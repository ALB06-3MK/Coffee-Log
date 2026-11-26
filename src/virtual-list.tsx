import { useRef, type ReactNode } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'

export function VirtualList<T>({ items, id, render, label, className, estimate }: {
  items: T[]; id: (item: T) => string; render: (item: T) => ReactNode;
  label: string; className: string; estimate: number
}) {
  const scroll = useRef<HTMLDivElement>(null)
  const virtual = useVirtualizer({
    count: items.length, enabled: items.length > 50, getScrollElement: () => scroll.current,
    estimateSize: () => estimate, getItemKey: index => id(items[index]!), overscan: 4,
  })
  if (items.length <= 50) return <ul className={className}>
    {items.map(item => <li key={id(item)}>{render(item)}</li>)}
  </ul>
  return <div ref={scroll} role="region" aria-label={label} tabIndex={0} style={{ height: '65vh', overflowY: 'auto' }}>
    <ul style={{ position: 'relative', height: virtual.getTotalSize() }}>
      {virtual.getVirtualItems().map(row => <li key={row.key.toString()} ref={virtual.measureElement}
        data-index={row.index} aria-posinset={row.index + 1} aria-setsize={items.length}
        style={{ position: 'absolute', insetInline: 0, top: 0, paddingBlockEnd: 8, transform: 'translateY(' + row.start + 'px)' }}>
        {render(items[row.index]!)}
      </li>)}
    </ul>
  </div>
}
