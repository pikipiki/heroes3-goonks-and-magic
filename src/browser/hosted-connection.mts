export type { HostedRuntime } from './engine/engine-gate.mjs'
export { canJoinHostedMatch } from './engine/engine-gate.mjs'
import type { EngineState } from './engine/engine-state.mjs'
import { watchState } from './engine/engine-state.mjs'
import type { HostedRuntime } from './engine/engine-gate.mjs'
import { joinHostedMatch } from './engine/engine-gate.mjs'
import { required } from './required-value.mjs'

export interface SocketTrace {
  opened?: boolean
  engineState?: number | undefined
}

export interface EngineSession {
  readonly sessionState?: number
  readonly onlineGame?: boolean
}

interface ConnectionRequest {
  readonly runtime: HostedRuntime
  readonly destination: URL
  readonly token: string
  readonly trace: SocketTrace
  readonly onLoading: () => void
}

const socketEvents = ['open', 'close', 'error']
const socketPatience = 30000
const loadingPatience = 90000

declare global {
  interface Window {
    goonkGameMenuState?: { readonly native?: EngineSession | null }
  }
}

export const readEngineState = () =>
  window.goonkGameMenuState?.native?.sessionState

function createTimeLimit(expire: () => void) {
  let limit: AbortSignal | undefined
  const cancel = () => limit?.removeEventListener('abort', expire)
  return {
    cancel,
    start(duration: number) {
      cancel()
      limit = AbortSignal.timeout(duration)
      limit.addEventListener('abort', expire, { once: true })
    },
  }
}

function openConnection(
  { runtime, destination, token, trace, onLoading }: ConnectionRequest,
  settle: (error?: Error) => void,
) {
  const sockets = runtime.websocket
  const { url, subprotocol } = sockets
  let started = false
  let opened = false
  let finished = false
  let stopWatching = () => {}
  const limit = createTimeLimit(() =>
    fail(opened ? 'load-timeout' : 'socket-timeout'),
  )

  function restoreSettings() {
    sockets.url = url
    sockets.subprotocol = subprotocol
  }

  function finish(error?: Error) {
    if (finished) return
    finished = true
    trace.opened = opened
    limit.cancel()
    restoreSettings()
    for (const event of socketEvents) sockets.on(event, undefined)
    stopWatching()
    settle(error)
  }

  function fail(phase: string) {
    finish(new Error('Hosted connection failed.', { cause: phase }))
  }

  function update(state: EngineState) {
    const { sessionState = NaN, onlineGame } = required(state, 'engine state')
    if (Number.isInteger(sessionState)) trace.engineState = sessionState
    if (sessionState === 6 && onlineGame) finish()
    else if (sessionState === 0 && started) fail('engine-ended')
    else if (sessionState > 0) {
      started = true
      if (sessionState === 5) onLoading()
    }
  }

  function open() {
    if (finished) return
    opened = true
    restoreSettings()
    limit.start(loadingPatience)
    onLoading()
  }

  limit.start(socketPatience)
  try {
    stopWatching = watchState(update)
    sockets.on('open', open)
    sockets.on('close', () => fail('socket-closed'))
    sockets.on('error', () => fail('socket-error'))
    sockets.url = destination.href
    sockets.subprotocol = `binary, goonk.${token}`
    joinHostedMatch(runtime)
  } catch {
    fail('engine-error')
  }
}

export const connectHostedMatch = (request: ConnectionRequest) =>
  new Promise<void>((resolve, reject) => {
    openConnection(request, (error) => {
      if (error) reject(error)
      else resolve()
    })
  })
