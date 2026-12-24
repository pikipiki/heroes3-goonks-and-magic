export interface HostedSockets {
  url: string
  subprotocol: string
  on: (event: string, handler: (() => void) | undefined) => void
}

export interface HostedRuntime {
  readonly websocket: HostedSockets
  readonly _vcmiJoinHostedMatch: () => void
}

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
  interface WindowEventMap {
    'goonk-state': CustomEvent<EngineSession>
  }
}

export const readEngineState = () =>
  window.goonkGameMenuState?.native?.sessionState

export const canJoinHostedMatch = (module: unknown): module is HostedRuntime =>
  typeof module === 'object' &&
  module !== null &&
  '_vcmiJoinHostedMatch' in module &&
  Boolean(module._vcmiJoinHostedMatch)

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
    window.removeEventListener('goonk-state', update)
    settle(error)
  }

  function fail(phase: string) {
    finish(new Error('Hosted connection failed.', { cause: phase }))
  }

  function update({ detail }: CustomEvent<EngineSession>) {
    const { sessionState = NaN, onlineGame } = detail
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
    window.addEventListener('goonk-state', update)
    sockets.on('open', open)
    sockets.on('close', () => fail('socket-closed'))
    sockets.on('error', () => fail('socket-error'))
    sockets.url = destination.href
    sockets.subprotocol = `binary, goonk.${token}`
    runtime._vcmiJoinHostedMatch()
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
