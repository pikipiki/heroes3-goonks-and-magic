import { it, expect, vi, afterEach } from 'vitest'
import { fetchEnginePackage } from '../../web/engine-startup.mjs'

afterEach(() => {
  vi.useRealTimers()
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
  vi.useFakeTimers()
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
  const pending = fetchEnginePackage('slow.data', 2, {
    fetcher: stalledFetcher,
    timeoutMs: 25,
    retries: 0,
  })
  const caught = pending.catch((error) => error)
  await vi.advanceTimersByTimeAsync(30)
  const error = await caught
  expect(aborted).toBe(true)
  expect(error.message).toBe('aborted')
})
