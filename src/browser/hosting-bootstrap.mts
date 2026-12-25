const STATUS_SELECTOR = '#hosting-status'
const RETRY_CONTAINER = '.spinner-content'
const RETRY_BUTTON = 'hosting-retry'
const RETRY_KEY_PREFIX = 'heroes-goonk.isolation.'
const WORKER_URL = './coi-serviceworker.js'
const WORKER_SCOPE = './'
const GAME_URL = './game.html'
const MAXIMUM_RETRIES = 2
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
const RETRY_KEY = RETRY_KEY_PREFIX + location.pathname

function showStatus(message: string): void {
  if (STATUS) {
    STATUS.textContent = message
  }
}

function retryCount(): number {
  return Number(sessionStorage.getItem(RETRY_KEY) || 0)
}

function retryStartup(): void {
  sessionStorage.removeItem(RETRY_KEY)
  location.reload()
}

function openGame(): void {
  sessionStorage.removeItem(RETRY_KEY)
  const game = new URL(GAME_URL, location.href)
  game.search = location.search
  game.hash = location.hash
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
  if (retryCount() >= MAXIMUM_RETRIES) {
    throw Error(RETRIES_EXHAUSTED)
  }

  showStatus(INSTALLING)
  await worker.register(WORKER_URL, {
    scope: WORKER_SCOPE,
    updateViaCache: 'none',
  })
  const limit = AbortSignal.timeout(INSTALL_LIMIT_MS)
  await Promise.race([waitForController(worker), installDeadline(limit)])
  sessionStorage.setItem(RETRY_KEY, String(retryCount() + 1))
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
  if (!window.isSecureContext) {
    throw Error(SECURE_CONTEXT_REQUIRED)
  }

  if (window.crossOriginIsolated) {
    openGame()
  } else {
    if (!('serviceWorker' in navigator)) {
      throw Error(WORKER_REQUIRED)
    }

    await enableIsolation(navigator.serviceWorker)
  }
} catch (error) {
  await showRetry(error)
}
