import { it, expect, vi, afterEach } from 'vitest'
import { runInNewContext } from 'node:vm'
import {
  enginePackageLoaderSource,
  fetchEnginePackage,
} from '../../web/engine-startup.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'

afterEach(() => {
  vi.restoreAllMocks()
  delete globalThis.Module
  delete globalThis.goonkEngineProgress
  delete globalThis.goonkEngineStartupError
  delete globalThis.goonkTemporaryBoot
})

function makeStreamResponse(chunks, status = 200) {
  let cursor = 0

  return {
    ok: status >= 200 && status < 300,
    status,
    body: {
      getReader() {
        return {
          async read() {
            if (cursor >= chunks.length) return { done: true, value: undefined }

            const value = chunks[cursor]

            cursor += 1

            return { done: false, value }
          },
        }
      },
    },
  }
}

it('streams chunks, tracks progress and retries transient HTTP errors', async () => {
  const calls = []
  const fetcher = vi.fn(async (name, options) => {
    calls.push({ name, cache: options.cache })

    if (calls.length === 1) return makeStreamResponse([], 503)

    return makeStreamResponse([new Uint8Array([1, 2]), new Uint8Array([3, 4])])
  })
  const moduleRef = {}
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
    (name, options) =>
      new Promise((resolve, reject) => {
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
  const caught = pending.catch((error) => error)

  expect(limits.map((limit) => limit.duration)).toEqual([25])
  expect(aborted).toBe(false)

  limits[0].expire()

  const error = await caught

  expect(aborted).toBe(true)
  expect(error.message).toBe('aborted')
})

it('gives every attempt its own limit and ignores an expiry after completion', async () => {
  const limits = controlNetworkLimits()
  const signals = []
  const fetcher = vi.fn((name, { signal }) => {
    signals.push(signal)

    if (signals.length > 1)
      return Promise.resolve(makeStreamResponse([new Uint8Array([5, 6])]))

    return new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason))
    })
  })
  const fail = vi.fn()

  globalThis.goonkTemporaryBoot = { fail }

  const pending = fetchEnginePackage('slow.data', 2, { fetcher })

  expect(fetcher).toHaveBeenCalledOnce()

  limits[0].expire()

  const bytes = await pending

  expect([...new Uint8Array(bytes)]).toEqual([5, 6])
  expect(limits.map((limit) => limit.duration)).toEqual([90000, 90000])
  expect(signals).toEqual(limits.map((limit) => limit.signal))

  limits[0].expire()
  limits[1].expire()
  await Promise.resolve()

  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(fail).not.toHaveBeenCalled()
  expect(globalThis.goonkEngineStartupError).toBeUndefined()
})

it('keeps the embedded loader self-contained and rejects a successful response without a body', async () => {
  const fetcher = vi.fn(async () => new Response(null))
  const embeddedFetch = vi.fn(fetcher.getMockImplementation())
  const namespace = { AbortSignal, Module: {}, fetch: embeddedFetch }
  const source = enginePackageLoaderSource()
  const loadPackage = runInNewContext(`${source}fetchRemotePackage`, namespace)

  await expect(loadPackage('missing-body.data', 2)).rejects.toThrow(
    'Engine data download is incomplete.',
  )

  await expect(
    fetchEnginePackage('missing-body.data', 2, { fetcher }),
  ).rejects.toThrow('Engine data download is incomplete.')

  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(embeddedFetch).toHaveBeenCalledTimes(2)
  expect(namespace.goonkEngineStartupError.message).toBe(
    'Engine data download is incomplete.',
  )
})
