import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchEnginePackage } from '../web/engine-startup.mjs'
import type { EngineDownloadModule } from '../src/browser/engine-startup.types.mts'
import type { StartupHost } from './engine-startup.test.types.mts'
declare const globalThis: StartupHost
test('Engine package retries a failed cold request and validates the complete bytes', async () => {
  let calls = 0
  const module: EngineDownloadModule = {}
  const bytes = await fetchEnginePackage('/engine.data', 3, {
    module,
    fetcher: async () => {
      if (++calls === 1) throw Error('Disconnected')
      return new Response(new Uint8Array([1, 2, 3]))
    },
  })
  assert.deepEqual([...new Uint8Array(bytes)], [1, 2, 3])
  assert.equal(calls, 2)
  if (
    module.dataFileDownloads === undefined ||
    module.dataFileDownloads['/engine.data'] === undefined
  ) {
    throw new Error('Missing engine progress')
  }
  assert.equal(module.dataFileDownloads['/engine.data'].loaded, 3)
})
test('A stalled package is aborted, retried, and reported instead of leaving the loader hanging', async (context) => {
  const durations: number[] = []
  context.mock.method(AbortSignal, 'timeout', (duration: number) => {
    durations.push(duration)
    const controller = new AbortController()
    queueMicrotask(() => controller.abort())
    return controller.signal
  })
  let attempts = 0,
    failure: unknown
  globalThis.goonkTemporaryBoot = {
    fail: (error) => {
      failure = error
    },
  }
  try {
    await assert.rejects(
      fetchEnginePackage('/engine.data', 3, {
        timeoutMs: 10,
        fetcher: async (url, { signal }) => {
          attempts++
          return new Promise((resolve, reject) =>
            signal.addEventListener('abort', () => reject(Error('Timed out'))),
          )
        },
      }),
      /Timed out/,
    )
    assert.equal(attempts, 2)
    assert.deepEqual(durations, [10, 10])
    if (!(failure instanceof Error)) {
      throw new Error('Expected load error')
    }
    assert.match(failure.message, /Timed out/)
  } finally {
    delete globalThis.goonkTemporaryBoot
    delete globalThis.goonkEngineStartupError
  }
})
test('A truncated successful HTTP response is retried and never installed', async () => {
  let calls = 0
  await assert.rejects(
    fetchEnginePackage('/engine.data', 3, {
      fetcher: async () => {
        calls++
        return new Response(new Uint8Array([1]))
      },
    }),
    /incomplete/,
  )
  assert.equal(calls, 2)
  delete globalThis.goonkEngineStartupError
})
