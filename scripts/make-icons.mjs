// Draws the رشفة app icons (Ruqaa wordmark, V60 in the gap, drop as the feh dot) into public/.
// Run: node scripts/make-icons.mjs
/* global atob, FontFace, document -- the drawing runs inside the browser page. */
import { Buffer } from 'node:buffer'
import { readFile, writeFile } from 'node:fs/promises'
import process from 'node:process'
import { chromium } from 'playwright-core'

const font = (await readFile('node_modules/@fontsource/aref-ruqaa/files/aref-ruqaa-arabic-700-normal.woff2')).toString('base64')
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' })
try {
  const page = await browser.newPage()
  const icons = await page.evaluate(async ({ font }) => {
    const bytes = Uint8Array.from(atob(font), (c) => c.charCodeAt(0))
    const face = new FontFace('Ruqaa', bytes.buffer, { weight: '700' })
    await face.load()
    document.fonts.add(face)

    const colors = { background: '#19211d', ink: '#f3efe6', accent: '#f2899b' }

    function draw(size, fill) {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = colors.background
      ctx.fillRect(0, 0, size, size)

      let fs = size * 0.3
      ctx.direction = 'rtl'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'alphabetic'
      const measure = (text) => { ctx.font = `700 ${fs}px Ruqaa`; return ctx.measureText(text).width }
      // Fit the whole mark into the requested share of the width.
      const widthAt = () => measure('رشـ') + fs * 0.7 + measure('ـڡة')
      fs *= (size * fill) / widthAt()
      ctx.font = `700 ${fs}px Ruqaa`

      const wStart = measure('رشـ')
      const gap = fs * 0.7
      const wEnd = measure('ـڡة')
      const total = wStart + gap + wEnd
      const right = size / 2 + total / 2
      const baseline = size * 0.63

      ctx.fillStyle = colors.ink
      ctx.fillText('رشـ', right, baseline)
      const endRight = right - wStart - gap
      ctx.fillText('ـڡة', endRight, baseline)

      // V60 between ش and ف.
      const cx = right - wStart - gap / 2
      const w = gap * 0.74
      const top = baseline - fs * 0.66
      ctx.fillStyle = colors.accent
      ctx.beginPath()
      ctx.moveTo(cx - w / 2, top)
      ctx.lineTo(cx + w / 2, top)
      ctx.lineTo(cx + w * 0.075, top + w * 0.44)
      ctx.lineTo(cx - w * 0.075, top + w * 0.44)
      ctx.closePath()
      ctx.fill()
      ctx.fillRect(cx - w * 0.54, top - w * 0.07, w * 1.08, w * 0.08)
      ctx.globalAlpha = 0.6
      ctx.fillRect(cx - w * 0.15, top + w * 0.52, w * 0.3, w * 0.14)
      ctx.globalAlpha = 0.75
      ctx.fillRect(cx - w * 0.3, top + w * 0.74, w * 0.6, w * 0.06)
      ctx.globalAlpha = 1

      // Drop as the dot of ف.
      const fehSpan = measure('ـڡ‍')
      const dx = endRight - fehSpan * 0.5 + fs * 0.1
      const dTop = baseline - fs * 0.86
      const dw = fs * 0.2
      const dh = fs * 0.28
      ctx.beginPath()
      ctx.moveTo(dx, dTop)
      ctx.bezierCurveTo(dx, dTop, dx - dw / 2, dTop + dh * 0.45, dx - dw / 2, dTop + dh * 0.66)
      ctx.arc(dx, dTop + dh * 0.66, dw / 2, Math.PI, 0, true)
      ctx.bezierCurveTo(dx + dw / 2, dTop + dh * 0.45, dx, dTop, dx, dTop)
      ctx.fill()
      return canvas.toDataURL('image/png')
    }

    return {
      'icon-512.png': draw(512, 0.74),
      'icon-192.png': draw(192, 0.74),
      'apple-touch-icon.png': draw(180, 0.74),
      'icon-maskable.png': draw(512, 0.6),
    }
  }, { font })
  for (const [name, url] of Object.entries(icons)) {
    await writeFile('public/' + name, Buffer.from(url.split(',')[1], 'base64'))
  }
} finally {
  await browser.close()
}
