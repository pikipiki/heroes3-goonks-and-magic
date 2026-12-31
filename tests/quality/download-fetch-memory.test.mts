import { requireFixture } from './node-fixture.mts'
import { required } from '../../src/browser/required-value.mts'
import { runInNewContext } from 'node:vm'
import { setFlagsFromString } from 'node:v8'
import { afterEach, expect, it, vi } from 'vitest'
import { downloadFetch } from '../../web/download-fetch.mjs'

import type {
  SignalClock,
  SignalDouble,
} from './network-limit-fixture.types.mts'

setFlagsFromString('--expose-gc')

const collectGarbage = requireFixture(runInNewContext('gc'), 'garbageCollector')

const nextTurn = (): Promise<void> =>
  new Promise<void>((resolve) => setImmediate(resolve))

declare const AbortSignal: SignalClock

afterEach(() => vi.restoreAllMocks())

it('keeps the retry signal alive when the browser frees memory', async () => {
  const signals: WeakRef<SignalDouble>[] = []
  const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
    const signal: SignalDouble = {
      addEventListener(name: 'abort', listener: () => void): void {
        this[name] = listener
      },
    }

    signals.push(new WeakRef(signal))

    return signal
  })
  const answer = { status: 200 }
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce({ status: 503 })
    .mockResolvedValueOnce(answer)
  const download = downloadFetch('/engine.data', {}, { fetcher })

  await vi.waitFor(() => expect(signals).toHaveLength(1))
  timeout.mockClear()

  await nextTurn()
  collectGarbage()
  await nextTurn()

  const signal = required(signals[0], 'signal reference').deref()

  expect(signal).toBeDefined()

  if (signal === undefined || signal.abort === undefined) {
    throw new Error('Missing abort listener')
  }

  signal.abort()

  await expect(download).resolves.toBe(answer)
})
