import { afterEach, describe, expect, test, vi } from 'vitest'
import { downloadFetch } from '../../web/download-fetch.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mts'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('engine download retries', () => {
  test.each([408, 429, 500, 502, 503, 504])(
    'retries HTTP %i and cancels its body',
    async (status) => {
      const cancel = vi.fn()
      const pause = vi.fn()
      const requestOptions = { headers: { range: 'bytes=100-199' } }
      const partialResponse = new Response('range', { status: 206 })
      const fetcher = vi
        .fn()
        .mockResolvedValueOnce({ status, body: { cancel } })
        .mockResolvedValueOnce(partialResponse)

      await expect(
        downloadFetch('/engine.wasm', requestOptions, { fetcher, pause }),
      ).resolves.toBe(partialResponse)
      expect(fetcher.mock.calls).toEqual([
        ['/engine.wasm', requestOptions],
        ['/engine.wasm', requestOptions],
      ])
      expect(cancel).toHaveBeenCalledOnce()
      expect(pause.mock.calls).toEqual([[400]])
    },
  )

  test('returns a permanent HTTP failure without retrying', async () => {
    const response = new Response('missing', { status: 404 })
    const fetcher = vi.fn().mockResolvedValue(response)
    const pause = vi.fn()

    await expect(
      downloadFetch('/engine.wasm', {}, { fetcher, pause }),
    ).resolves.toBe(response)
    expect(fetcher).toHaveBeenCalledOnce()
    expect(pause).not.toHaveBeenCalled()
    expect(response.bodyUsed).toBe(false)
  })

  test('returns the last transient HTTP response after two retries', async () => {
    const lastResponse = new Response('unavailable', { status: 503 })
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(lastResponse)
    const pause = vi.fn()

    await expect(
      downloadFetch('/engine.wasm', {}, { fetcher, pause }),
    ).resolves.toBe(lastResponse)
    expect(fetcher).toHaveBeenCalledTimes(3)
    expect(pause.mock.calls).toEqual([[400], [800]])
    expect(lastResponse.bodyUsed).toBe(false)
  })

  test('waits for each retry signal before trying again', async () => {
    const limits = controlNetworkLimits()
    const error = new TypeError('Connection lost')
    const fetcher = vi.fn().mockRejectedValue(error)

    vi.stubGlobal('fetch', fetcher)

    const failure = expect(downloadFetch('/engine.wasm')).rejects.toBe(error)

    await vi.waitFor(() => expect(limits).toHaveLength(1))

    if (limits[0] === undefined) {
      throw new Error('Expected fixture value')
    }

    expect(limits[0].duration).toBe(400)
    expect(fetcher).toHaveBeenCalledTimes(1)

    if (limits[0] === undefined) {
      throw new Error('Expected fixture value')
    }

    limits[0].expire()
    await vi.waitFor(() => expect(limits).toHaveLength(2))

    if (limits[1] === undefined) {
      throw new Error('Expected fixture value')
    }

    expect(limits[1].duration).toBe(800)
    expect(fetcher).toHaveBeenCalledTimes(2)

    if (limits[1] === undefined) {
      throw new Error('Expected fixture value')
    }

    limits[1].expire()
    await failure

    expect(fetcher).toHaveBeenCalledTimes(3)
    expect(limits).toHaveLength(2)
  })
})
