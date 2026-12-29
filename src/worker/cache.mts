import { hasExpectedOfflineHtmlRelease } from '../browser/offline-html-release.mts'
import { createInstalledImageReader } from './cache-image.mts'
import { cacheKey } from './cache-key.mts'
import { isolateResponse } from './isolation.mts'

import type { CacheContext, OfflineRelease } from './site.types.mts'

const CACHE_PREFIX = 'heroes-goonk-shell:'
const RETRYABLE_STATUS = new Set([502, 503, 504])
const RETRY_COUNT = 3
const RETRY_STEP_MS = 250
const BATCH_SIZE = 8
const GAME_PAGE = 'game.html'
const START_PAGE = 'index.html'
const APPLY_RELEASE = 'goonk.apply-offline-release'
const QUOTA_ERROR = /quota|space|storage|disk|full/i

function waitForRetry(delay: number): Promise<void> {
  const signal = AbortSignal.timeout(delay)

  return new Promise((resolve) => {
    function retry(): void {
      resolve()
    }

    signal.addEventListener('abort', retry, { once: true })
  })
}

async function fetchShell(
  request: Request | URL,
  options?: RequestInit,
): Promise<Response> {
  for (let attempt = 1; attempt < RETRY_COUNT; attempt++) {
    try {
      const response = await fetch(request, options)
      if (!RETRYABLE_STATUS.has(response.status)) {
        return response
      }

      await response.body?.cancel()
    } catch {
      await waitForRetry(RETRY_STEP_MS * attempt)

      continue
    }

    await waitForRetry(RETRY_STEP_MS * attempt)
  }

  return fetch(request, options)
}

function isQuotaFailure(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false
  }

  const name = 'name' in error ? String(error.name || '') : ''
  const message = 'message' in error ? String(error.message || '') : ''

  return QUOTA_ERROR.test(name + ' ' + message)
}

async function previousResponse(
  caches: readonly Cache[],
  entryKey: string,
): Promise<Response | undefined> {
  for (const cache of caches) {
    const response = await cache.match(entryKey)
    if (response) {
      return response
    }
  }
}

async function installFile(
  context: CacheContext,
  caches: readonly Cache[],
  release: OfflineRelease,
  current: Cache,
  file: string,
  digest: string,
): Promise<void> {
  const address = context.fileUrl(file)
  const entryKey = cacheKey(context.fileUrl, file, digest)
  const saved = await previousResponse(caches, entryKey)
  if (saved) {
    await current.put(entryKey, saved)

    return
  }

  const htmlVersion = release.htmlVersions[file]
  const integrity = htmlVersion ? '' : 'sha256-' + digest
  const response = await fetchShell(address, { cache: 'reload', integrity })
  if (!response.ok) {
    throw new Error('Offline install failed for ' + file)
  }

  if (htmlVersion) {
    const source = await response.clone().text()
    if (!hasExpectedOfflineHtmlRelease(source, htmlVersion)) {
      throw new Error('Offline release changed during install')
    }
  }

  await current.put(entryKey, response)
}

async function installRelease(
  context: CacheContext,
  prefix: string,
  release: OfflineRelease,
): Promise<void> {
  const current = await caches.open(context.name)
  const names = await caches.keys()
  const previous = names.filter(
    (name) => name.startsWith(prefix) && name !== context.name,
  )
  const oldCaches = await Promise.all(previous.map((name) => caches.open(name)))
  const files = [...context.files]

  function installEntry([file, digest]: [string, string]): Promise<void> {
    return installFile(context, oldCaches, release, current, file, digest)
  }

  try {
    for (let start = 0; start < files.length; start += BATCH_SIZE) {
      const batch = files.slice(start, start + BATCH_SIZE)
      await Promise.all(batch.map(installEntry))
    }
  } catch (error) {
    await caches.delete(context.name)
    if (!isQuotaFailure(error)) {
      throw error
    }
  }
}

async function activateRelease(
  worker: ServiceWorkerGlobalScope,
  context: CacheContext,
  prefix: string,
): Promise<void> {
  for (const name of await caches.keys()) {
    if (name.startsWith(prefix) && name !== context.name) {
      await caches.delete(name)
    }
  }

  await worker.clients.claim()
}

function shown(client: WindowClient): boolean {
  return client.visibilityState === 'visible' || client.focused
}

function isApplyRelease(message: unknown): boolean {
  const isDocument = message && typeof message === 'object'
  if (!isDocument || !('type' in message)) {
    return false
  }

  return message.type === APPLY_RELEASE
}

async function applyRelease(
  worker: ServiceWorkerGlobalScope,
  game: URL,
  source: ExtendableMessageEvent['source'],
  port: MessagePort,
): Promise<void> {
  const windows = await worker.clients.matchAll({
    type: 'window',
    includeUncontrolled: true,
  })

  function isGame(client: WindowClient): boolean {
    try {
      return new URL(client.url).pathname === game.pathname
    } catch {
      return false
    }
  }

  const games = windows.filter(isGame)
  const hasClientAddress = source && 'url' in source
  const isClient = hasClientAddress && 'id' in source
  const client = isClient ? source : null
  const sourceUrl = client?.url ? new URL(client.url) : null
  const sourceIsGame =
    sourceUrl?.origin === game.origin && sourceUrl.pathname === game.pathname
  const otherVisibleGame = client?.id
    ? games.some((other) => other.id !== client.id && shown(other))
    : games.filter(shown).length > 1
  const canApply = sourceIsGame || !source
  const ready = canApply && !otherVisibleGame
  port.postMessage(ready)
  if (ready) {
    await worker.skipWaiting()
  }
}

function sameScope(request: Request, address: URL, scope: URL): boolean {
  const localGet = request.method === 'GET' && address.origin === scope.origin
  const underScope = address.pathname.startsWith(scope.pathname)
  const invalidCache =
    request.cache === 'only-if-cached' && request.mode !== 'same-origin'

  const inScope = localGet && underScope

  return inScope && !invalidCache
}

function createFetchHandler(
  context: CacheContext,
  scope: URL,
): (event: FetchEvent) => void {
  const readInstalledImage = createInstalledImageReader(context)

  async function serve(request: Request, file: string): Promise<Response> {
    const digest = context.files.get(file)
    if (digest && !request.headers.has('range')) {
      const entryKey = cacheKey(context.fileUrl, file, digest)
      const cached = await caches.match(entryKey, { cacheName: context.name })
      if (cached) {
        return isolateResponse(cached)
      }
    }

    try {
      const fetched = await (digest ? fetchShell(request) : fetch(request))

      return isolateResponse(fetched)
    } catch (error) {
      if (request.destination === 'image' && file.startsWith('assets/data/')) {
        const response = await readInstalledImage(file).catch(() => undefined)
        if (response) {
          return isolateResponse(response)
        }
      }

      throw error
    }
  }

  function fetchFromScope(event: FetchEvent): void {
    const { request } = event
    const address = new URL(request.url)
    if (!sameScope(request, address, scope)) {
      return
    }

    const file = address.pathname.slice(scope.pathname.length) || START_PAGE
    event.respondWith(serve(request, file))
  }

  return fetchFromScope
}

export function registerReleaseCache(
  worker: ServiceWorkerGlobalScope,
  scope: URL,
  release: OfflineRelease | null,
): void {
  const prefix = CACHE_PREFIX + scope.pathname + ':'
  const name = prefix + release?.id
  const files = new Map(Object.entries(release?.files || {}))

  function fileUrl(file: string): URL {
    return new URL(file, scope)
  }

  const context = { name, files, fileUrl }

  function install(event: ExtendableEvent): void {
    if (release) {
      event.waitUntil(installRelease(context, prefix, release))
    }
  }

  function message(event: ExtendableMessageEvent): void {
    const payload: unknown = event.data
    const port = event.ports[0]
    if (isApplyRelease(payload) && port) {
      event.waitUntil(
        applyRelease(worker, fileUrl(GAME_PAGE), event.source, port),
      )
    }
  }

  function activate(event: ExtendableEvent): void {
    event.waitUntil(activateRelease(worker, context, prefix))
  }

  worker.addEventListener('install', install)
  worker.addEventListener('message', message)
  worker.addEventListener('activate', activate)
  worker.addEventListener('fetch', createFetchHandler(context, scope))
}
