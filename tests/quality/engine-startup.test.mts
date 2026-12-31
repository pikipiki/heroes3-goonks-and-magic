import { it, expect, vi, afterEach } from 'vitest'
import { runInNewContext } from 'node:vm'
import {
  enginePackageLoaderSource,
  fetchEnginePackage,
} from '../../web/engine-startup.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mts'

import { requireFixture } from './node-fixture.mts'
import type {
  EngineDownloadModule,
  PackageFetcher,
  PackageRequest,
  PackageResponse,
  PackageRead,
} from '../../src/browser/engine-startup.types.mts'

declare const globalThis: {
  Module?: EngineDownloadModule
  goonkEngineProgress?: unknown
  goonkEngineStartupError?: unknown
  goonkTemporaryBoot?: { fail: (reason: unknown) => void }
  fetch: PackageFetcher
}

afterEach(() => {
  vi.restoreAllMocks()
  delete globalThis.Module
  delete globalThis.goonkEngineProgress
  delete globalThis.goonkEngineStartupError
  delete globalThis.goonkTemporaryBoot
})

function makeStreamResponse(
  chunks: Uint8Array[],
  status = 200,
): PackageResponse {
  let cursor = 0

  return {
    ok: status >= 200 && status < 300,
    status,
    body: {
      getReader() {
        return {
          async read(): Promise<PackageRead> {
            if (cursor >= chunks.length) return { done: true, value: undefined }

            const value = chunks[cursor]

            if (value === undefined) {
              throw new Error('Missing chunk')
            }

            cursor += 1

            return { done: false, value }
          },
        }
      },
    },
  }
}

it('streams chunks, tracks progress and retries transient HTTP errors', async () => {
  const calls: { name: string; cache: string }[] = []
  const fetcher = vi.fn(async (name: string, options: PackageRequest) => {
    calls.push({ name, cache: options.cache })

    if (calls.length === 1) return makeStreamResponse([], 503)

    return makeStreamResponse([new Uint8Array([1, 2]), new Uint8Array([3, 4])])
  })
  const moduleRef: EngineDownloadModule = {}
  const buffer = await fetchEnginePackage('vcmi.data', 4, {
    module: moduleRef,
    fetcher,
    retries: 1,
  })

  expect(Array.from(new Uint8Array(buffer))).toEqual([1, 2, 3, 4])
  expect(calls).toEqual([
    { name: 'vcmi.data', cache: 'default' },
    { name: 'vcmi.data', cache: 'reload' },
  ])

  if (moduleRef.dataFileDownloads === undefined) {
    throw new Error('Missing download')
  }

  expect(moduleRef.dataFileDownloads['vcmi.data']).toEqual({
    loaded: 4,
    total: 4,
  })
  expect(globalThis.goonkEngineProgress).toEqual({
    loaded: 4,
    total: 4,
    attempt: 1,
  })
})

it('reports incomplete downloads, timeouts and default globals on failure', async () => {
  const failSpy = vi.fn()

  globalThis.goonkTemporaryBoot = { fail: failSpy }
  globalThis.fetch = vi.fn(async () =>
    makeStreamResponse([new Uint8Array([7, 8])]),
  )

  await expect(fetchEnginePackage('broken.data', 5)).rejects.toThrow(
    'Engine data download is incomplete.',
  )
  expect(globalThis.goonkEngineStartupError).toBeInstanceOf(Error)
  expect(failSpy).toHaveBeenCalledTimes(1)

  delete globalThis.goonkTemporaryBoot

  let aborted = false
  const stalledFetcher = vi.fn(
    (name: string, options: PackageRequest) =>
      new Promise<PackageResponse>((resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          aborted = true
          reject(new Error('aborted'))
        })
      }),
  )
  const limits = controlNetworkLimits()
  const pending = fetchEnginePackage('slow.data', 2, {
    fetcher: stalledFetcher,
    timeoutMs: 25,
    retries: 0,
  })
  const caught = pending.catch((error: unknown) => error)

  expect(limits.map((limit) => limit.duration)).toEqual([25])
  expect(aborted).toBe(false)

  if (limits[0] === undefined) {
    throw new Error('Missing timeout')
  }

  limits[0].expire()

  const error = await caught

  expect(aborted).toBe(true)

  if (typeof error !== 'object' || error === null) {
    throw new Error('Missing error')
  }

  if (!('message' in error)) {
    throw new Error('Missing message')
  }

  expect(error.message).toBe('aborted')
})

it('gives every attempt its own limit and ignores an expiry after completion', async () => {
  const limits = controlNetworkLimits()
  const signals: AbortSignal[] = []
  const fetcher = vi.fn((name: string, { signal }: PackageRequest) => {
    signals.push(signal)

    if (signals.length > 1)
      return Promise.resolve(makeStreamResponse([new Uint8Array([5, 6])]))

    return new Promise<PackageResponse>((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason))
    })
  })
  const fail = vi.fn()

  globalThis.goonkTemporaryBoot = { fail }

  const pending = fetchEnginePackage('slow.data', 2, { fetcher })

  expect(fetcher).toHaveBeenCalledOnce()

  if (limits[0] === undefined) {
    throw new Error('Missing timeout')
  }

  limits[0].expire()

  const bytes = await pending

  expect([...new Uint8Array(bytes)]).toEqual([5, 6])
  expect(limits.map((limit) => limit.duration)).toEqual([90000, 90000])
  expect(signals).toEqual(limits.map((limit) => limit.signal))

  limits[0].expire()

  if (limits[1] === undefined) {
    throw new Error('Missing timeout')
  }

  limits[1].expire()
  await Promise.resolve()

  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(fail).not.toHaveBeenCalled()
  expect(globalThis.goonkEngineStartupError).toBeUndefined()
})

it('keeps the embedded loader self-contained and rejects a successful response without a body', async () => {
  const fetcher = vi.fn(async () => new Response(null))
  const embeddedFetch = vi.fn(fetcher.getMockImplementation())
  const namespace: {
    AbortSignal: typeof AbortSignal
    Module: EngineDownloadModule
    fetch: typeof embeddedFetch
    goonkEngineStartupError?: Error
  } = { AbortSignal, Module: {}, fetch: embeddedFetch }
  const source = enginePackageLoaderSource()
  const loadPackage = requireFixture(
    runInNewContext(`${source}fetchRemotePackage`, namespace),
    'packageLoader',
  )

  await expect(loadPackage('missing-body.data', 2)).rejects.toThrow(
    'Engine data download is incomplete.',
  )

  await expect(
    fetchEnginePackage('missing-body.data', 2, { fetcher }),
  ).rejects.toThrow('Engine data download is incomplete.')

  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(embeddedFetch).toHaveBeenCalledTimes(2)

  if (namespace.goonkEngineStartupError === undefined) {
    throw new Error('Missing startup error')
  }

  expect(namespace.goonkEngineStartupError.message).toBe(
    'Engine data download is incomplete.',
  )
})
