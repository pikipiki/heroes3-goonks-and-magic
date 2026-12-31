import { pictureSizes } from './picture-size.mjs'
import { startReliefLoop } from './relief-loop.mjs'
import type { ReliefQuality, ScreenPoint } from '../contracts/relief.types.mjs'
import type { ActiveDisplay } from './relief-display.types.mjs'
import type {
  PixelSize,
  ReliefDisplay,
  ReliefDisplayOptions,
  ReliefFrames,
  ReliefPainter,
  SizedQuality,
} from '../contracts/graphics.types.mjs'

function request(draw: (moment: number) => void): number {
  return requestAnimationFrame(draw)
}

function cancel(frame: number): void {
  cancelAnimationFrame(frame)
}

function readClock(): number {
  return performance.now()
}

const BROWSER_FRAMES: ReliefFrames = {
  request,
  cancel,
  now: readClock,
}

const NO_PICTURE: PixelSize = { width: 1, height: 1 }

export function createReliefDisplay({
  canvas,
  host,
  readGravity,
  onShown,
}: ReliefDisplayOptions): ReliefDisplay {
  let active: ActiveDisplay | undefined
  let sized: SizedQuality = { quality: 'light', scale: 1 }

  function resizePicture(painter: ReliefPainter, next: SizedQuality): void {
    const { clientWidth: width, clientHeight: height } = host
    const screen = { width, height, density: devicePixelRatio }
    const sizes = pictureSizes(screen, next)

    sized = next
    canvas.width = sizes.canvas.width
    canvas.height = sizes.canvas.height
    painter.resize(sizes.scene, next.quality)
  }

  function shrink(painter: ReliefPainter): void {
    canvas.width = 1
    canvas.height = 1
    painter.resize(NO_PICTURE, 'light')
  }

  function hide(): void {
    if (active) {
      active.loop.stop()
      shrink(active.painter)
    }

    active = undefined
    canvas.remove()
    onShown(false)
  }

  function show(painter: ReliefPainter, quality: ReliefQuality): void {
    function resize(next: SizedQuality): void {
      resizePicture(painter, next)
    }

    host.append(canvas)
    const loop = startReliefLoop({
      frames: BROWSER_FRAMES,
      quality,
      readGravity,
      resize,
      paint: painter.paint,
    })

    active = { painter, loop }
    onShown(true)
  }

  function refresh(): void {
    if (active) {
      resizePicture(active.painter, sized)
      active.loop.settle()
    }
  }

  function settle(): void {
    active?.loop.settle()
  }

  function push(gesture: ScreenPoint): void {
    active?.loop.push(gesture)
  }

  return { hide, show, refresh, settle, push }
}
