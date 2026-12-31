import { canShowRelief } from './device-support.mjs'
import { watchDevice } from './device-watch.mjs'
import { createGraphics, openContext, readAbilities } from './graphics.mjs'
import { createReliefDisplay } from './relief-display.mjs'
import { knownQuality } from './known-quality.mjs'
import { linkPrograms } from './programs.mjs'
import { createReliefPresence } from './relief-presence.mjs'
import { choiceAfterLoss } from './restart-policy.mjs'
import type {
  ReliefDisplay,
  ReliefLeave,
  ReliefPainter,
  ReliefScreenOptions,
  ReliefSession,
} from '../contracts/graphics.types.mjs'

function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')

  canvas.className = 'relief-canvas'
  canvas.setAttribute('aria-hidden', 'true')

  return canvas
}

function release(context: WebGL2RenderingContext): void {
  if (context.isContextLost()) {
    knownQuality.lighten()
  } else {
    context.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

function runScreen(
  options: ReliefScreenOptions,
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
): ReliefSession {
  const { host, prepare, onShown, onLeave } = options
  const listeners = new AbortController()
  const { signal } = listeners
  const { quality } = options
  let losses = 0

  function close(): void {
    listeners.abort()
    display.hide()
    release(context)
  }

  function leave(reason: ReliefLeave): void {
    close()
    onLeave(reason)
  }

  async function start(): Promise<void> {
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

  function restartLater(): void {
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

  function onRestored(): void {
    void start()
  }

  function onSize(): void {
    display.refresh()
  }

  function onVisible(): void {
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

  const display: ReliefDisplay = createReliefDisplay({
    canvas,
    host,
    readGravity,
    onShown,
  })

  function show(painter: ReliefPainter): void {
    display.show(painter, quality)
  }

  const presence = createReliefPresence({ show, hide: display.hide })
  const { isReady, wake, rest } = presence

  void start()

  return { canvas, push: display.push, isReady, wake, rest, close }
}

export function openReliefScreen(
  options: ReliefScreenOptions,
): ReliefSession | undefined {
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
