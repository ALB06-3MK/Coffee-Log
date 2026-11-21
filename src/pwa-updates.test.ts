import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { watchPwaUpdates } from './pwa-updates'

function browser() {
  const registration = { update: vi.fn().mockResolvedValue(undefined) }
  const workers = Object.assign(new EventTarget(), {
    controller: null as object | null,
    getRegistration: vi.fn().mockResolvedValue(registration),
    register: vi.fn().mockResolvedValue(registration),
  })
  const connection = { onLine: true, serviceWorker: workers }
  const documentEvents = Object.assign(new EventTarget(), { visibilityState: 'visible' })
  const windowEvents = Object.assign(new EventTarget(), { setInterval, clearInterval })
  vi.stubGlobal('navigator', connection)
  vi.stubGlobal('document', documentEvents)
  vi.stubGlobal('window', windowEvents)
  return { connection, documentEvents, registration, windowEvents, workers }
}

beforeEach(() => {
  vi.stubEnv('PROD', true)
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('registers on first use and announces a replacement worker after the first controller', async () => {
  const { workers } = browser()
  workers.getRegistration.mockResolvedValueOnce(undefined)
  const onUpdate = vi.fn()
  const stop = watchPwaUpdates(onUpdate)

  await vi.advanceTimersByTimeAsync(0)
  expect(workers.register).toHaveBeenCalledWith('/sw.js', { updateViaCache: 'none' })
  workers.controller = {}
  workers.dispatchEvent(new Event('controllerchange'))
  expect(onUpdate).not.toHaveBeenCalled()
  workers.controller = {}
  workers.dispatchEvent(new Event('controllerchange'))
  expect(onUpdate).toHaveBeenCalledOnce()

  stop?.()
  workers.controller = {}
  workers.dispatchEvent(new Event('controllerchange'))
  expect(onUpdate).toHaveBeenCalledOnce()
})

it('checks again when online or visible and while a tab stays in the foreground', async () => {
  const { connection, documentEvents, registration, windowEvents } = browser()
  connection.onLine = false
  const stop = watchPwaUpdates(() => {})
  await vi.advanceTimersByTimeAsync(0)
  expect(registration.update).not.toHaveBeenCalled()

  connection.onLine = true
  windowEvents.dispatchEvent(new Event('online'))
  await vi.advanceTimersByTimeAsync(0)
  expect(registration.update).toHaveBeenCalledTimes(1)
  documentEvents.visibilityState = 'hidden'
  await vi.advanceTimersByTimeAsync(60 * 60 * 1000)
  expect(registration.update).toHaveBeenCalledTimes(1)

  documentEvents.visibilityState = 'visible'
  documentEvents.dispatchEvent(new Event('visibilitychange'))
  await vi.advanceTimersByTimeAsync(0)
  expect(registration.update).toHaveBeenCalledTimes(2)
  await vi.advanceTimersByTimeAsync(60 * 60 * 1000)
  expect(registration.update).toHaveBeenCalledTimes(3)
  stop?.()
})
