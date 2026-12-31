import { canShowRelief } from './device-support.mjs'
import { watchDevice } from './device-watch.mjs'
import { createGraphics, openContext, readAbilities } from './graphics.mjs'
import { createReliefDisplay } from './relief-display.mjs'
import { knownQuality } from './known-quality.mjs'
import { linkPrograms } from './programs.mjs'
import { createReliefPresence } from './relief-presence.mjs'
import { choiceAfterLoss } from './restart-policy.mjs'
function createCanvas() {
  const canvas = document.createElement('canvas')
  canvas.className = 'relief-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  return canvas
}
function release(context) {
  if (context.isContextLost()) {
    knownQuality.lighten()
  } else {
    context.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
function runScreen(options, canvas, context) {
  const { host, prepare, onShown, onLeave } = options
  const listeners = new AbortController()
  const { signal } = listeners
  const { quality } = options
  let losses = 0
  function close() {
    listeners.abort()
    display.hide()
    release(context)
  }
  function leave(reason) {
    close()
    onLeave(reason)
  }
  async function start() {
    const startedAfter = losses
    try {
      const painter = await prepare(createGraphics(context))
      await linkPrograms(context)
      if (startedAfter === losses && !signal.aborted) {
        presence.accept(painter)
      }
    } catch (error) {
      const isExpected = signal.aborted || context.isContextLost()
      if (!isExpected) {
        console.error(error)
        leave('failed')
      }
    }
  }
  function restartLater() {
    losses += 1
    presence.forget()
    const choice = choiceAfterLoss(losses)
    if (choice === 'give-up' || presence.isResting()) {
      leave('lost')
      return
    }
    if (choice === 'restart-light') {
      knownQuality.lighten()
    }
    display.hide()
  }
  function onRestored() {
    void start()
  }
  function onSize() {
    display.refresh()
  }
  function onVisible() {
    display.settle()
  }
  const readGravity = watchDevice({
    canvas,
    host,
    signal,
    onLost: restartLater,
    onRestored,
    onSize,
    onVisible,
  })
  const display = createReliefDisplay({
    canvas,
    host,
    readGravity,
    onShown,
  })
  function show(painter) {
    display.show(painter, quality)
  }
  const presence = createReliefPresence({ show, hide: display.hide })
  const { isReady, wake, rest } = presence
  void start()
  return { canvas, push: display.push, isReady, wake, rest, close }
}
export function openReliefScreen(options) {
  const canvas = createCanvas()
  const context = openContext(canvas)
  if (!context) {
    options.onLeave('webgl')
    return undefined
  }
  if (!canShowRelief(readAbilities(context))) {
    options.onLeave('memory')
    return undefined
  }
  return runScreen(options, canvas, context)
}
