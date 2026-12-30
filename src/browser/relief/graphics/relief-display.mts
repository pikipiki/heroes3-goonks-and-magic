import type {
  ReliefDisplay,
  ReliefDisplayOptions,
  ReliefFrames,
  ReliefLoop,
  ReliefPainter,
  SizedQuality,
} from '../contracts/graphics.types.mjs'
import { pictureSizes } from './picture-size.mjs'
import { startReliefLoop } from './relief-loop.mjs'

const BROWSER_FRAMES: ReliefFrames = {
  request: (draw) => requestAnimationFrame(draw),
  cancel: (request) => {
    cancelAnimationFrame(request)
  },
  now: () => performance.now(),
}

interface ActiveDisplay {
  readonly painter: ReliefPainter
  readonly loop: ReliefLoop
}

export function createReliefDisplay({
  canvas,
  host,
  readGravity,
  onShown,
  onSlow,
}: ReliefDisplayOptions): ReliefDisplay {
  let active: ActiveDisplay | undefined
  let sized: SizedQuality = { quality: 'light', scale: 1 }

  function resize(painter: ReliefPainter, next: SizedQuality): void {
    const { clientWidth: width, clientHeight: height } = host
    const screen = { width, height, density: devicePixelRatio }
    const sizes = pictureSizes(screen, next)

    sized = next
    canvas.width = sizes.canvas.width
    canvas.height = sizes.canvas.height
    painter.resize(sizes.scene, next.quality)
  }

  function hide(): void {
    active?.loop.stop()
    active = undefined
    canvas.remove()
    onShown(false)
  }

  return {
    hide,
    show: (painter, quality) => {
      host.append(canvas)
      const loop = startReliefLoop({
        frames: BROWSER_FRAMES,
        quality,
        readGravity,
        resize: (next) => {
          resize(painter, next)
        },
        paint: painter.paint,
        leave: onSlow,
      })

      active = { painter, loop }
      onShown(true)
    },
    refresh: () => {
      if (active) {
        resize(active.painter, sized)
        active.loop.settle()
      }
    },
    settle: () => {
      active?.loop.settle()
    },
    push: (push) => {
      active?.loop.push(push)
    },
  }
}
