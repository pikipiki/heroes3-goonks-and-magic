import { pictureSizes } from './picture-size.mjs'
import { startReliefLoop } from './relief-loop.mjs'
function request(draw) {
  return requestAnimationFrame(draw)
}
function cancel(frame) {
  cancelAnimationFrame(frame)
}
function readClock() {
  return performance.now()
}
const BROWSER_FRAMES = {
  request,
  cancel,
  now: readClock,
}
const NO_PICTURE = { width: 1, height: 1 }
export function createReliefDisplay({ canvas, host, readGravity, onShown }) {
  let active
  let sized = { quality: 'light', scale: 1 }
  function resizePicture(painter, next) {
    const { clientWidth: width, clientHeight: height } = host
    const screen = { width, height, density: devicePixelRatio }
    const sizes = pictureSizes(screen, next)
    sized = next
    canvas.width = sizes.canvas.width
    canvas.height = sizes.canvas.height
    painter.resize(sizes.scene, next.quality)
  }
  function shrink(painter) {
    canvas.width = 1
    canvas.height = 1
    painter.resize(NO_PICTURE, 'light')
  }
  function hide() {
    if (active) {
      active.loop.stop()
      shrink(active.painter)
    }
    active = undefined
    canvas.remove()
    onShown(false)
  }
  function show(painter, quality) {
    function resize(next) {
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
  function refresh() {
    if (active) {
      resizePicture(active.painter, sized)
      active.loop.settle()
    }
  }
  function settle() {
    active?.loop.settle()
  }
  function push(gesture) {
    active?.loop.push(gesture)
  }
  return { hide, show, refresh, settle, push }
}
