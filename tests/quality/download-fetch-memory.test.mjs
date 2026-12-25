import { runInNewContext } from 'node:vm'
import { setFlagsFromString } from 'node:v8'
import { afterEach, expect, it, vi } from 'vitest'
import { downloadFetch } from '../../web/download-fetch.mjs'

setFlagsFromString('--expose-gc')

const collectGarbage = runInNewContext('gc')

const nextTurn = () => new Promise((resolve) => setImmediate(resolve))

afterEach(() => vi.restoreAllMocks())

it('keeps the retry signal alive when the browser frees memory', async () => {
  const signals = []
  const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
    const signal = {
      addEventListener(name, listener) {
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

  const signal = signals[0].deref()

  expect(signal).toBeDefined()

  signal.abort()

  await expect(download).resolves.toBe(answer)
})
