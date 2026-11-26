import { createServer } from 'node:net'
import process from 'node:process'
import console from 'node:console'
import lighthouse from 'lighthouse'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const socket = createServer()
await new Promise(resolve => socket.listen(0, '127.0.0.1', resolve))
const port = socket.address().port
await new Promise(resolve => socket.close(resolve))
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge',
  args: ['--remote-debugging-port=' + port] })
try {
  const url = 'http://127.0.0.1:' + server.httpServer.address().port
  const result = await lighthouse(url, { port, onlyCategories: ['performance', 'accessibility'], logLevel: 'error' })
  const { categories, audits } = result.lhr
  if (process.env.AUDIT_DETAILS) {
    for (const id of ['long-tasks', 'bootup-time', 'mainthread-work-breakdown', 'largest-contentful-paint-element']) {
      console.log(id, audits[id]?.details?.items?.slice(0, 5))
    }
  }
  for (const category of Object.values(categories)) {
    console.log(category.id, category.score * 100)
    for (const ref of category.auditRefs) {
      const audit = audits[ref.id]
      if (ref.weight && audit.score !== null && audit.score < 0.9) {
        console.log(audit.id, audit.displayValue ?? '', audit.details?.items?.map(row => row.node?.selector).filter(Boolean))
      }
    }
    if (category.score < 0.9) process.exitCode = 1
  }
} finally {
  await browser.close()
  await server.close()
}
