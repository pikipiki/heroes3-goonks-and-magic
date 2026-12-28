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
const SECURE_CONTEXT_REQUIRED = 'hosting.startup.secureContextRequired'
const WORKER_REQUIRED = 'hosting.startup.workerRequired'
const RETRIES_EXHAUSTED = 'hosting.startup.retriesExhausted'
const INSTALLING = 'hosting.startup.installing'
const INSTALL_EXPIRED = 'hosting.startup.installExpired'
const RETRY_LABEL = 'hosting.startup.retry'
const LANGUAGE_STORAGE = 'heroes-goonk.language'
const ENGLISH_MESSAGES = 'meta[name="goonk-hosting-messages-en"]'
const FRENCH_MESSAGES = 'meta[name="goonk-hosting-messages-fr"]'

const STATUS = document.querySelector(STATUS_SELECTOR)
const RETRY_KEY = createIsolationSessionKey(location.pathname)

function preferredHostingCatalogue(): string {
  try {
    if (localStorage.getItem(LANGUAGE_STORAGE) === 'en') {
      return ENGLISH_MESSAGES
    }
  } catch {
    return FRENCH_MESSAGES
  }

  return FRENCH_MESSAGES
}

function readHostingCatalogue(selector: string): unknown {
  const catalogue = document.querySelector<HTMLMetaElement>(selector)
  if (!catalogue) {
    return undefined
  }

  try {
    const messages: unknown = JSON.parse(catalogue.content)

    return messages
  } catch {
    return undefined
  }
}

function catalogueMessage(
  catalogue: unknown,
  messageKey: string,
): string | undefined {
  if (typeof catalogue !== 'object' || catalogue === null) {
    return undefined
  }

  const message: unknown = Reflect.get(catalogue, messageKey)
  if (typeof message !== 'string') {
    return undefined
  }

  return message
}

function hostingText(messageKey: string): string {
  const preferred = preferredHostingCatalogue()
  const catalogue = readHostingCatalogue(preferred)
  const localized = catalogueMessage(catalogue, messageKey)
  if (localized !== undefined) {
    return localized
  }

  const fallback = readHostingCatalogue(FRENCH_MESSAGES)
  const message = catalogueMessage(fallback, messageKey) ?? messageKey

  return message
}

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
    signal.addEventListener(
      'abort',
      () => reject(Error(hostingText(INSTALL_EXPIRED))),
      {
        once: true,
      },
    )
  })
}

async function enableIsolation(worker: ServiceWorkerContainer): Promise<void> {
  const initialAttempt = readHostingRetryState(
    sessionStorage.getItem(RETRY_KEY),
  )
  if (initialAttempt.blocked) {
    throw Error(hostingText(RETRIES_EXHAUSTED))
  }

  showStatus(hostingText(INSTALLING))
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
  retry.textContent = hostingText(RETRY_LABEL)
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
    throw Error(hostingText(SECURE_CONTEXT_REQUIRED))
  }

  if (action === 'worker-required') {
    throw Error(hostingText(WORKER_REQUIRED))
  }

  if (action === 'game') {
    openGame()
  } else {
    await enableIsolation(navigator.serviceWorker)
  }
} catch (error) {
  await showRetry(error)
}
