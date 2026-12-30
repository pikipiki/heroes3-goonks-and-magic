import { pictureSizes } from './picture-size.mjs'
import { startReliefLoop } from './relief-loop.mjs'
const BROWSER_FRAMES = {
  request: (draw) => requestAnimationFrame(draw),
  cancel: (request) => {
    cancelAnimationFrame(request)
  },
  now: () => performance.now(),
}
export function createReliefDisplay({
  canvas,
  host,
  readGravity,
  onShown,
  onSlow,
}) {
  let active
  let sized = { quality: 'light', scale: 1 }
  function resize(painter, next) {
    const { clientWidth: width, clientHeight: height } = host
    const screen = { width, height, density: devicePixelRatio }
    const sizes = pictureSizes(screen, next)
    sized = next
    canvas.width = sizes.canvas.width
    canvas.height = sizes.canvas.height
    painter.resize(sizes.scene, next.quality)
  }
  function hide() {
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
