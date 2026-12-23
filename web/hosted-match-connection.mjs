import { openedSocket } from './hosted-link.mjs'

const socketLimit = 30_000
const loadLimit = 90_000
const loading = 5
const playing = 6

export function hostedDestination(target, matchId, attempt) {
  const destination = new URL(`/hosted/game/${matchId}`, target)
  destination.protocol = destination.protocol === 'https:' ? 'wss:' : 'ws:'
  if (attempt) destination.searchParams.set('attempt', attempt)
  return destination
}

const stopListening = (sockets) => {
  for (const event of ['open', 'close', 'error']) sockets.on(event, undefined)
}

export function connectHostedMatch(
  runtime,
  destination,
  token,
  onLoading,
  trace,
  cancelled,
) {
  return new Promise((resolve, reject) => {
    const sockets = runtime.websocket
    const { url, subprotocol } = sockets
    const restoreSettings = () => Object.assign(sockets, { url, subprotocol })
    let started = false
    let opened = false
    let finished = false
    let socket
    let limit
    const expire = () => fail(opened ? 'load-timeout' : 'socket-timeout')
    const abandon = () => {
      fail('cancelled')
      socket?.close()
      if (!opened)
        sockets.on('open', (descriptor) =>
          openedSocket(runtime, descriptor)?.close(),
        )
    }
    const finish = (error) => {
      if (finished) return
      finished = true
      trace.opened = opened
      limit.removeEventListener('abort', expire)
      cancelled?.removeEventListener('abort', abandon)
      restoreSettings()
      stopListening(sockets)
      window.removeEventListener('goonk-state', update)
      if (error) reject(error)
      else resolve(socket)
    }
    const update = ({ detail: state }) => {
      if (Number.isInteger(state.sessionState))
        trace.engineState = state.sessionState
      if (state.sessionState === playing && state.onlineGame) {
        finish()
      } else if (state.sessionState === 0 && started) {
        fail('engine-ended')
      } else if (state.sessionState > 0) {
        started = true
        if (state.sessionState === loading) onLoading()
      }
    }
    const fail = (phase) =>
      finish(new Error('Hosted connection failed.', { cause: phase }))
    const timeLimit = (duration) => {
      limit?.removeEventListener('abort', expire)
      limit = AbortSignal.timeout(duration)
      limit.addEventListener('abort', expire, { once: true })
    }
    timeLimit(socketLimit)
    cancelled?.addEventListener('abort', abandon, { once: true })
    try {
      window.addEventListener('goonk-state', update)
      sockets.on('open', (descriptor) => {
        if (finished) return
        opened = true
        socket = openedSocket(runtime, descriptor)
        restoreSettings()
        timeLimit(loadLimit)
        onLoading()
      })
      sockets.on('close', () => fail('socket-closed'))
      sockets.on('error', () => fail('socket-error'))
      sockets.url = destination.href
      sockets.subprotocol = `binary, goonk.${token}`
      runtime._vcmiJoinHostedMatch()
    } catch {
      fail('engine-error')
    }
  })
}
