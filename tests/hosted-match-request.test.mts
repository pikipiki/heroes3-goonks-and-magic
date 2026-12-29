import assert from 'node:assert/strict'
import test from 'node:test'
import { requestHostedMatch } from '../web/hosted-match-request.mjs'

test('a dedicated match request survives a cold start with the same creation ID', async (t): Promise<void> => {
  const requests: string[] = []
  t.mock.method(AbortSignal, 'timeout', (): AbortSignal => {
    const limit = new AbortController()
    queueMicrotask(() => limit.abort())
    return limit.signal
  })
  t.mock.method(
    globalThis,
    'fetch',
    async (
      _url: string | URL | Request,
      options: { body: string },
    ): Promise<Response> => {
      requests.push(options.body)
      if (requests.length === 1) throw new TypeError('Gateway unavailable')
      return new Response(null, { status: requests.length === 2 ? 503 : 201 })
    },
  )
  const body = JSON.stringify({ requestId: 'same-id' })
  let waits = 0
  const response = await requestHostedMatch(
    'https://example.test/hosted/matches',
    { method: 'POST', body },
    (): number => waits++,
  )
  assert.equal(response.status, 201)
  assert.equal(waits, 2)
  assert.deepEqual(requests, [body, body, body])
})

test('a dedicated match request returns an application error without retrying', async (t): Promise<void> => {
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    async (): Promise<Response> => new Response(null, { status: 409 }),
  )
  const response = await requestHostedMatch(
    'https://example.test/hosted/matches',
  )
  assert.equal(response.status, 409)
  assert.equal(fetch.mock.callCount(), 1)
})
