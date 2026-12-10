import { noteVisual } from './flavor-icons'

export type ShareCard = {
  beanName: string
  roaster?: string
  origin?: string
  process?: string
  notes: string[]
  method: string
  rows: { label: string; value: string }[]
  rating?: number
  tried: boolean
  /** Recipe text for the QR code, so a friend can import the picture. */
  code?: string
}

/** Plain-text version for messaging apps. */
export function shareText(cards: readonly ShareCard[], appName: string) {
  return cards.map((card) => [
    '☕ ' + card.beanName + (card.roaster ? ' — ' + card.roaster : ''),
    [card.origin, card.process].filter(Boolean).join(' / '),
    card.notes.length ? card.notes.map((note) => noteVisual(note).emoji + ' ' + note).join('  ') : '',
    card.method + (card.rating ? '  ' + '★'.repeat(card.rating) : ''),
    ...card.rows.map((row) => row.label + ': ' + row.value),
  ].filter(Boolean).join('\n')).join('\n\n') + '\n\n— ' + appName
}

function wrap(context: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word
    if (context.measureText(next).width > width && line) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

/** Draws one recipe card as a 1080 × 1350 PNG for sharing as an image. */
export async function cardImage(card: ShareCard, options: { dir: 'rtl' | 'ltr'; appName: string; dark: boolean; scanHint: string }) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  const height = card.code ? 1760 : 1350
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas unavailable')
  await document.fonts?.ready
  const font = getComputedStyle(document.body).fontFamily || 'sans-serif'
  const ink = options.dark ? '#eef3ee' : '#1f2a24'
  const muted = options.dark ? '#a9b8ad' : '#5d6c62'
  const gradient = context.createLinearGradient(0, 0, 1080, height)
  gradient.addColorStop(0, options.dark ? '#1d2a23' : '#eef3ec')
  gradient.addColorStop(1, options.dark ? '#3a1d22' : '#f7dfe1')
  context.fillStyle = gradient
  context.fillRect(0, 0, 1080, height)
  context.direction = options.dir
  context.textAlign = options.dir === 'rtl' ? 'right' : 'left'
  const x = options.dir === 'rtl' ? 990 : 90
  let y = 170

  context.fillStyle = '#b8323f'
  context.font = `700 38px ${font}`
  context.fillText(card.method, x, y)
  y += 95
  context.fillStyle = ink
  context.font = `800 86px ${font}`
  for (const line of wrap(context, card.beanName, 900).slice(0, 2)) {
    context.fillText(line, x, y)
    y += 98
  }
  context.fillStyle = muted
  context.font = `500 40px ${font}`
  const meta = [card.roaster, card.origin, card.process].filter(Boolean).join('  /  ')
  if (meta) {
    context.fillText(meta, x, y)
    y += 80
  }
  if (card.notes.length) {
    context.font = `600 42px ${font}`
    context.fillStyle = ink
    const notes = card.notes.slice(0, 6).map((note) => noteVisual(note).emoji + ' ' + note).join('    ')
    for (const line of wrap(context, notes, 900).slice(0, 2)) {
      context.fillText(line, x, y)
      y += 62
    }
    y += 30
  }
  const panelTop = y
  context.fillStyle = options.dark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.75)'
  context.beginPath()
  context.roundRect(70, panelTop, 940, Math.min(card.rows.length, 7) * 92 + 50, 44)
  context.fill()
  y = panelTop + 90
  for (const row of card.rows.slice(0, 7)) {
    context.fillStyle = muted
    context.font = `500 38px ${font}`
    context.textAlign = options.dir === 'rtl' ? 'right' : 'left'
    context.fillText(row.label, x - (options.dir === 'rtl' ? 20 : -20), y)
    context.fillStyle = ink
    context.font = `800 44px ${font}`
    context.textAlign = options.dir === 'rtl' ? 'left' : 'right'
    context.direction = 'ltr'
    context.fillText(row.value, options.dir === 'rtl' ? 110 : 970, y)
    context.direction = options.dir
    y += 92
  }
  context.textAlign = 'center'
  if (card.code) {
    const { default: QRCode } = await import('qrcode')
    const qr = document.createElement('canvas')
    await QRCode.toCanvas(qr, card.code, { width: 400, margin: 3, errorCorrectionLevel: 'M' })
    context.drawImage(qr, 340, height - 515, 400, 400)
    context.fillStyle = ink
    context.font = `600 32px ${font}`
    context.fillText(options.scanHint, 540, height - 540)
  }
  context.fillStyle = muted
  context.font = `600 34px ${font}`
  context.fillText((card.rating ? '★'.repeat(card.rating) + '   ' : '') + options.appName, 540, height - 55)
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('No image')), 'image/png'))
}
