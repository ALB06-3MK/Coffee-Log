const checkIntervalMs = 60 * 60 * 1000

export function watchPwaUpdates(onUpdate: () => void) {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

  const workers = navigator.serviceWorker
  let controller = workers.controller
  let checking = false

  function controllerChanged() {
    const next = workers.controller
    if (controller && next && controller !== next) onUpdate()
    controller = next
  }

  async function checkForUpdate() {
    if (checking || document.visibilityState !== 'visible' || !navigator.onLine) return
    checking = true
    try {
      const registration = await workers.getRegistration()
      if (registration) {
        await registration.update()
      } else {
        await workers.register(import.meta.env.BASE_URL + 'sw.js', { updateViaCache: 'none' })
      }
    } catch {
      // The next foreground or online check can retry after a transient failure.
    } finally {
      checking = false
    }
  }

  workers.addEventListener('controllerchange', controllerChanged)
  document.addEventListener('visibilitychange', checkForUpdate)
  window.addEventListener('online', checkForUpdate)
  const interval = window.setInterval(checkForUpdate, checkIntervalMs)
  void checkForUpdate()

  return () => {
    workers.removeEventListener('controllerchange', controllerChanged)
    document.removeEventListener('visibilitychange', checkForUpdate)
    window.removeEventListener('online', checkForUpdate)
    window.clearInterval(interval)
  }
}
