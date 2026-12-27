import { hostedGameLocation } from './hosted-game-location.mjs'
import {
  createIsolationSessionKey,
  readHostingRetryState,
} from './hosting-retry-state.mjs'
import { hostingStartupGate } from './hosting-startup-gate.mjs'

const STATUS_SELECTOR = '#hosting-status'
const RETRY_CONTAINER = '.spinner-content'
const RETRY_BUTTON = 'hosting-retry'
const WORKER_URL = './coi-serviceworker.js'
const WORKER_SCOPE = './'
const INSTALL_LIMIT_MS = 120_000
const SECURE_CONTEXT_REQUIRED = 'Ouvre ce site en HTTPS pour lancer le jeu.'
const WORKER_REQUIRED =
  'Ce navigateur ne permet pas le démarrage du moteur. Essaie un navigateur récent.'
const RETRIES_EXHAUSTED =
  'Le démarrage est bloqué. Autorise les service workers pour ce site, puis réessaie.'
const INSTALLING = 'Préparation du premier lancement…'
const INSTALL_EXPIRED =
  'Le premier lancement prend trop de temps. Recharge la page.'
const RETRY_LABEL = 'Réessayer'

const STATUS = document.querySelector(STATUS_SELECTOR)
const RETRY_KEY = createIsolationSessionKey(location.pathname)

function showStatus(message: string): void {
  if (STATUS) {
    STATUS.textContent = message
  }
}

function retryStartup(): void {
  sessionStorage.removeItem(RETRY_KEY)
  location.reload()
}

function openGame(): void {
  sessionStorage.removeItem(RETRY_KEY)
  const currentPage = new URL(location.href)
  const game = hostedGameLocation(currentPage)
  location.replace(game)
}

async function waitForController(
  worker: ServiceWorkerContainer,
): Promise<void> {
  await worker.ready
  if (!worker.controller) {
    await new Promise<void>((complete) => {
      worker.addEventListener('controllerchange', () => complete(), {
        once: true,
      })
    })
  }
}

function installDeadline(signal: AbortSignal): Promise<never> {
  return new Promise((_complete, reject) => {
    signal.addEventListener('abort', () => reject(Error(INSTALL_EXPIRED)), {
      once: true,
    })
  })
}

async function enableIsolation(worker: ServiceWorkerContainer): Promise<void> {
  const initialAttempt = readHostingRetryState(
    sessionStorage.getItem(RETRY_KEY),
  )
  if (initialAttempt.blocked) {
    throw Error(RETRIES_EXHAUSTED)
  }

  showStatus(INSTALLING)
  await worker.register(WORKER_URL, {
    scope: WORKER_SCOPE,
    updateViaCache: 'none',
  })
  const limit = AbortSignal.timeout(INSTALL_LIMIT_MS)
  await Promise.race([waitForController(worker), installDeadline(limit)])
  const latestAttempt = readHostingRetryState(sessionStorage.getItem(RETRY_KEY))
  sessionStorage.setItem(RETRY_KEY, latestAttempt.nextStoredValue)
  location.reload()
}

async function showRetry(error: unknown): Promise<void> {
  const message = error instanceof Error ? error.message : String(error)
  showStatus(message)
  const { createUIElement } = await import('./web/ui/material-components.mjs')
  const retry = createUIElement('button')
  retry.id = RETRY_BUTTON
  retry.textContent = RETRY_LABEL
  retry.addEventListener('click', retryStartup)
  document.querySelector(RETRY_CONTAINER)?.append(retry)
}

try {
  const secure = window.isSecureContext
  const isolated = secure && window.crossOriginIsolated
  const needsWorker = secure && !isolated
  const workerAvailable = needsWorker && 'serviceWorker' in navigator
  const action = hostingStartupGate({ secure, isolated, workerAvailable })

  if (action === 'secure-required') {
    throw Error(SECURE_CONTEXT_REQUIRED)
  }

  if (action === 'worker-required') {
    throw Error(WORKER_REQUIRED)
  }

  if (action === 'game') {
    openGame()
  } else {
    await enableIsolation(navigator.serviceWorker)
  }
} catch (error) {
  await showRetry(error)
}
