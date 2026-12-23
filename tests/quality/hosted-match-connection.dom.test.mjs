import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  connectHostedMatch,
  hostedDestination,
} from '../../web/hosted-match-connection.mjs'
import {
  createMockRuntime,
  defaultPool,
  dispatchEngineState,
  matchId,
  shortCode,
} from './hosted-turn-notifications-fixtures.mjs'
import { socketFiles } from './hosted-link-fixtures.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'

const destination = hostedDestination(defaultPool, matchId)
let limits

beforeEach(() => {
  limits = controlNetworkLimits()
})
afterEach(() => vi.restoreAllMocks())

function join(onJoin, { trace = {}, cancelled, sockets = [] } = {}) {
  let listeners
  const { runtime } = createMockRuntime((registered, engine) => {
    listeners = registered
    onJoin?.(registered, engine)
  })
  runtime.FS = socketFiles(sockets)
  const onLoading = vi.fn()
  const connection = connectHostedMatch(
    runtime,
    destination,
    shortCode,
    onLoading,
    trace,
    cancelled,
  )
  return { runtime, connection, onLoading, trace, listeners: () => listeners }
}

it('builds a socket address with the attempt only when it is traced', () => {
  expect(destination.protocol).toMatch(/^wss?:$/u)
  expect(destination.search).toBe('')
  expect(hostedDestination('http://127.0.0.1:8080/', matchId, 'one').href).toBe(
    `ws://127.0.0.1:8080/hosted/game/${matchId}?attempt=one`,
  )
})

it('returns the opened socket once the engine is in the match', async () => {
  const socket = new EventTarget()
  const trace = {}
  const { runtime, connection, onLoading } = join(
    (listeners) => {
      listeners.open(3)
      dispatchEngineState({})
      dispatchEngineState({ sessionState: 5 })
      dispatchEngineState({ sessionState: 6, onlineGame: true })
    },
    { trace, sockets: { 3: socket } },
  )
  expect(await connection).toBe(socket)
  expect(onLoading).toHaveBeenCalledTimes(2)
  expect(trace).toEqual({ engineState: 6, opened: true })
  expect(runtime.websocket.url).not.toBe(destination.href)
})

it.each([
  ['socket-closed', (listeners) => listeners.close()],
  ['socket-error', (listeners) => listeners.error()],
  [
    'engine-ended',
    () => {
      dispatchEngineState({ sessionState: 0 })
      dispatchEngineState({ sessionState: 1 })
      dispatchEngineState({ sessionState: 0 })
    },
  ],
  [
    'engine-error',
    () => {
      throw new Error('The engine stopped')
    },
  ],
])('reports %s', async (cause, onJoin) => {
  await expect(join(onJoin).connection).rejects.toMatchObject({ cause })
})

it('limits the opening, then the loading', async () => {
  const opening = join()
  limits.at(-1).expire()
  await expect(opening.connection).rejects.toMatchObject({
    cause: 'socket-timeout',
  })
  const loading = join((listeners) => listeners.open(0))
  limits.at(-1).expire()
  await expect(loading.connection).rejects.toMatchObject({
    cause: 'load-timeout',
  })
})

it.each([
  ['before', undefined],
  ['after', (listeners) => listeners.open(0)],
])(
  'closes the socket when the player gives up %s it opens',
  async (_when, onJoin) => {
    const cancelling = new AbortController()
    const socket = { close: vi.fn() }
    const { connection, listeners } = join(onJoin, {
      cancelled: cancelling.signal,
      sockets: [socket],
    })
    cancelling.abort()
    await expect(connection).rejects.toMatchObject({ cause: 'cancelled' })
    if (!onJoin) listeners().open(0)
    expect(socket.close).toHaveBeenCalledOnce()
  },
)

it('ignores the callbacks of a finished connection', async () => {
  const { runtime, connection, listeners } = join()
  const { open, error } = listeners()
  error()
  await expect(connection).rejects.toMatchObject({ cause: 'socket-error' })
  runtime.websocket.url = 'ws://next-session'
  open(0)
  error()
  expect(runtime.websocket.url).toBe('ws://next-session')
})
