/* global navigator, document */
import { performance } from 'node:perf_hooks'
import console from 'node:console'
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { readFile } from 'node:fs/promises'
import process from 'node:process'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { fixtures } from './seed-performance.mjs'

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const base = 'http://127.0.0.1:' + server.httpServer.address().port
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' })
const errors = []
try {
  const { backup, catalog } = fixtures()
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  const go = hash => page.goto(base + '/#/' + hash)
  async function restore(data) {
    await go('settings')
    await page.locator('input[type=file]').setInputFiles({
      name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
    })
    await page.getByRole('dialog').getByRole('button', { name: 'استبدل البيانات المحلية' }).click()
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
  }
  await go('beans')
  await page.getByText('أضف أول نوع بن', { exact: true }).waitFor()
  await page.keyboard.press('Tab')
  assert.ok(await page.evaluate(() => !!document.activeElement?.matches(':focus-visible')))
  await go('settings')
  await page.locator('input[type=file]').setInputFiles({
    name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{"version":999}'),
  })
  await page.getByText('الملف غير صالح أو ناقص أو بإصدار غير مدعوم.').waitFor()
  await restore(backup)
  await go('')
  const rows = page.locator('li[aria-setsize="5000"]')
  await rows.first().waitFor()
  assert.ok(await rows.count() < 35)
  await rows.first().locator('..').locator('..').evaluate(el => { el.scrollTop = el.scrollHeight })
  await page.locator('li[aria-posinset="5000"]').waitFor()
  const start = performance.now()
  await page.reload()
  await rows.first().waitFor()
  const startup = Math.round(performance.now() - start)
  const quickStart = performance.now()
  await rows.first().getByRole('button', { name: 'سجّل تحضيرًا مماثلًا' }).click()
  await page.getByRole('link', { name: 'كرّر هذا التحضير' }).waitFor()
  const quick = Math.round(performance.now() - quickStart)
  assert.ok(quick < 10000)
  await page.getByRole('link', { name: 'كرّر هذا التحضير' }).click()
  await page.getByRole('button', { name: 'احفظ التحضير' }).click()
  await page.getByRole('link', { name: 'كرّر هذا التحضير' }).waitFor()
  await go('settings')
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'تصدير JSON' }).click()])
  const saved = JSON.parse(await readFile(await file.path(), 'utf8'))
  assert.equal(saved.brews.length, 5002)
  await restore(saved)
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'تصدير JSON' }).waitFor()
  await go('')
  await page.locator('li[aria-setsize="5002"]').first().waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.dir === 'rtl' && document.documentElement.scrollWidth <= 360))
  await context.close()

  const perf = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 360, height: 800 } })
  await perf.route('**/reference-beans.json', route => route.fulfill({ json: catalog }))
  const search = await perf.newPage()
  await search.goto(base + '/#/roasters')
  await search.locator('li[aria-setsize="250"]').first().waitFor()
  assert.ok(await search.locator('li[aria-setsize="250"]').count() <= 12)
  const searchStart = performance.now()
  await search.getByRole('searchbox').fill('محمصة 249')
  await search.getByRole('link', { name: /محمصة 249/ }).click()
  await search.getByRole('button', { name: /بن تجريبي 249 / }).first().waitFor()
  const searchAndOpenMs = Math.round(performance.now() - searchStart)
  await search.getByRole('button', { name: /بن تجريبي 249 / }).first().click()
  await search.getByRole('dialog').getByRole('link', { name: 'أضف إلى حبوبي' }).click()
  await search.getByRole('button', { name: 'احفظ البن' }).waitFor()
  for (const route of ['beans', 'beans/new', 'grinders', 'settings', 'roasters']) {
    await search.goto(base + '/#/' + route)
    await search.locator('main h1').waitFor()
    assert.ok(await search.evaluate(() => document.documentElement.scrollWidth <= 360), route)
  }
  console.log(JSON.stringify({ brews: 5000, catalog: catalog.length, startupMs: startup, quickLogMs: quick,
    searchAndOpenMs }))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
