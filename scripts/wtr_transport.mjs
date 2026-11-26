import process from 'node:process'
// WTR publishes Product JSON-LD on the public detail document.
import { request } from 'playwright-core'
import { createInterface } from 'node:readline'
const client = await request.newContext({ userAgent: 'CoffeeLogReference/1.0 (offline factual coffee catalog builder)' })
for await (const line of createInterface({ input: process.stdin })) {
  try {
    const response = await client.get(JSON.parse(line), { maxRedirects: 0, timeout: 25000 })
    const status = response.status()
    process.stdout.write(JSON.stringify({ status, text: status === 200 ? await response.text() : '' }) + '\n')
    await response.dispose()
  } catch {
    process.stdout.write(JSON.stringify({ status: 503, text: '' }) + '\n')
  }
}
await client.dispose()
