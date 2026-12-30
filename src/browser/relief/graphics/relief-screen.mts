import { canShowRelief } from './device-support.mjs'
import { watchDevice } from './device-watch.mjs'
import { createGraphics, openContext, readAbilities } from './graphics.mjs'
import { createReliefDisplay } from './relief-display.mjs'
import { choiceAfterLoss } from './restart-policy.mjs'
import type {
  ReliefDisplay,
  ReliefLeave,
  ReliefScreenOptions,
  ReliefSession,
} from '../contracts/graphics.types.mjs'
import type { ReliefQuality } from '../contracts/relief.types.mjs'

function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')

  canvas.className = 'relief-canvas'
  canvas.setAttribute('aria-hidden', 'true')

  return canvas
}

function runScreen(
  options: ReliefScreenOptions,
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
): ReliefSession {
  const { host, prepare, onShown, onLeave } = options
  const listeners = new AbortController()
  const { signal } = listeners
  let quality: ReliefQuality = options.quality
  let losses = 0

  function close(): void {
    listeners.abort()
    display.hide()
  }

  function leave(reason: ReliefLeave): void {
    close()
    onLeave(reason)
  }

  async function start(): Promise<void> {
    const startedAfter = losses

    try {
      const painter = await prepare(createGraphics(context))
      const isCurrent = startedAfter === losses && !signal.aborted

      if (isCurrent) {
        display.show(painter, quality)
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
    const choice = choiceAfterLoss(losses)

    if (choice === 'give-up') {
      leave('lost')

      return
    }

    quality = choice === 'restart-light' ? 'light' : quality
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

  function onSlow(): void {
    leave('slow')
  }

  const display: ReliefDisplay = createReliefDisplay({
    canvas,
    host,
    readGravity,
    onShown,
    onSlow,
  })

  void start()

  return { canvas, push: display.push, close }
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
