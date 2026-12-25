import { startWait } from './timed-wait.mjs'

const updateCheckMs = 12000
const installationMs = 120000
const activationRequestMs = 8000
const activationMs = 8000
const slowUpdateMs = 1500
const backgroundCheckIntervalMs = 30000

type ShowStatus = (message: string) => void

async function withTimeout<Result>(
  promise: Promise<Result>,
  duration: number,
): Promise<Result | void> {
  const limit = startWait(duration)
  try {
    return await Promise.race([promise, limit.finished])
  } finally {
    limit.cancel()
  }
}

async function findPendingRelease(registration: ServiceWorkerRegistration) {
  if (registration.waiting) return registration.waiting

  const updating = registration.update().catch(() => {})
  if (registration.installing) await updating
  else if (registration.waiting)
    await Promise.race([updating, startWait(slowUpdateMs).finished])
  else await updating

  return registration.installing || registration.waiting
}

function waitForInstallation(worker: ServiceWorker) {
  return new Promise<void>((resolve) => {
    const check = () => {
      if (worker.state === 'installing') return

      worker.removeEventListener('statechange', check)
      resolve()
    }

    worker.addEventListener('statechange', check)
    check()
  })
}

function reload() {
  location.reload()

  return true
}

async function activateRelease(
  serviceWorker: ServiceWorkerContainer,
  waiting: ServiceWorker,
  changed: () => boolean,
  showStatus: ShowStatus,
) {
  const channel = new MessageChannel()
  const events = new AbortController()
  const switched = new Promise<boolean>((resolve) => {
    serviceWorker.addEventListener(
      'controllerchange',
      () => {
        if (changed()) resolve(true)
      },
      { signal: events.signal },
    )
  })
  try {
    const accepted = new Promise<boolean>((resolve) => {
      channel.port1.onmessage = (event) => resolve(event.data === true)
    })
    try {
      const deadline = Date.now() + activationRequestMs
      waiting.postMessage({ type: 'goonk.apply-offline-release', deadline }, [
        channel.port2,
      ])
    } catch (error) {
      if (changed()) return reload()

      if (waiting.state === 'redundant') return false

      throw error
    }

    const answer = Promise.race([accepted, switched])
    if (!(await withTimeout(answer, activationRequestMs)))
      return changed() ? reload() : false

    showStatus('Application de la mise à jour…')
    if (changed() || (await withTimeout(switched, activationMs)))
      return reload()

    throw Error(
      'La mise à jour est prête mais le navigateur ne l’a pas encore activée.',
    )
  } finally {
    channel.port1.close()
    events.abort()
  }
}

export async function refreshOfflineRelease(
  showStatus: ShowStatus,
): Promise<boolean> {
  const { serviceWorker } = navigator
  if (!serviceWorker || !crossOriginIsolated || !navigator.onLine) return false

  const controller = serviceWorker.controller
  const registration = serviceWorker.register(
    new URL('../coi-serviceworker.js', import.meta.url),
    { updateViaCache: 'none' },
  )
  const registered = registration.catch((error: unknown) => {
    const reason = error instanceof Error ? error.message : undefined
    console.warn('Offline cache unavailable:', reason)

    return undefined
  })
  if (!controller) return false

  const changed = () =>
    !!serviceWorker.controller && serviceWorker.controller !== controller

  const pending = await withTimeout(
    registered.then((found) => found && findPendingRelease(found)),
    updateCheckMs,
  )
  if (changed()) return reload()

  if (pending?.state === 'installing') {
    showStatus('Téléchargement de la mise à jour…')
    await withTimeout(waitForInstallation(pending), installationMs)
    if (changed()) return reload()
  }

  const waiting = pending && (await registered)?.waiting
  if (!waiting) return false

  return activateRelease(serviceWorker, waiting, changed, showStatus)
}

function followInstallation(
  worker: ServiceWorker | null,
  notify: (worker: ServiceWorker) => void,
) {
  if (!worker) return

  if (worker.state === 'installed') {
    notify(worker)

    return
  }

  const onState = () => {
    if (worker.state === 'installed') {
      worker.removeEventListener('statechange', onState)
      notify(worker)
    } else if (worker.state === 'redundant') {
      worker.removeEventListener('statechange', onState)
    }
  }

  worker.addEventListener('statechange', onState)
}

export async function watchOfflineRelease(
  onReady?: (worker: ServiceWorker) => void,
): Promise<() => void> {
  const { serviceWorker } = navigator
  if (!serviceWorker || !crossOriginIsolated) return () => {}

  const registration = await serviceWorker.getRegistration().catch(() => null)
  if (!registration) return () => {}

  let lastCheck = Date.now()
  let notifiedWorker: ServiceWorker | null = null

  const notify = (worker: ServiceWorker) => {
    if (worker === notifiedWorker || worker.state === 'redundant') return

    notifiedWorker = worker
    onReady?.(worker)
  }

  if (registration.waiting) notify(registration.waiting)
  else followInstallation(registration.installing, notify)

  const onUpdateFound = () =>
    followInstallation(registration.installing, notify)

  const check = () => {
    if (document.visibilityState !== 'visible' || !navigator.onLine) return

    const now = Date.now()
    if (now - lastCheck < backgroundCheckIntervalMs) return

    lastCheck = now
    registration.update().catch(() => {})
  }

  const onOnline = () => {
    lastCheck = 0
    check()
  }

  registration.addEventListener('updatefound', onUpdateFound)
  document.addEventListener('visibilitychange', check)
  window.addEventListener('online', onOnline)

  return () => {
    registration.removeEventListener('updatefound', onUpdateFound)
    document.removeEventListener('visibilitychange', check)
    window.removeEventListener('online', onOnline)
  }
}
