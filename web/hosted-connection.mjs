import { required } from './required-value.mjs'
const socketEvents = ['open', 'close', 'error']
const socketPatience = 30000
const loadingPatience = 90000
export const readEngineState = () =>
  window.goonkGameMenuState?.native?.sessionState
export const canJoinHostedMatch = (module) =>
  typeof module === 'object' &&
  module !== null &&
  '_vcmiJoinHostedMatch' in module &&
  Boolean(module._vcmiJoinHostedMatch)
function createTimeLimit(expire) {
  let limit
  const cancel = () => limit?.removeEventListener('abort', expire)
  return {
    cancel,
    start(duration) {
      cancel()
      limit = AbortSignal.timeout(duration)
      limit.addEventListener('abort', expire, { once: true })
    },
  }
}
function openConnection(
  { runtime, destination, token, trace, onLoading },
  settle,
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
  function finish(error) {
    if (finished) return
    finished = true
    trace.opened = opened
    limit.cancel()
    restoreSettings()
    for (const event of socketEvents) sockets.on(event, undefined)
    window.removeEventListener('goonk-state', update)
    settle(error)
  }
  function fail(phase) {
    finish(new Error('Hosted connection failed.', { cause: phase }))
  }
  function update({ detail }) {
    const { sessionState = NaN, onlineGame } = required(detail, 'engine state')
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
export const connectHostedMatch = (request) =>
  new Promise((resolve, reject) => {
    openConnection(request, (error) => {
      if (error) reject(error)
      else resolve()
    })
  })
