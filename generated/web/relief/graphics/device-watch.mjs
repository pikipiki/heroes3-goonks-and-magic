import { readGravity } from '../maths/tilt.mjs'
export function watchDevice({
  canvas,
  host,
  signal,
  onLost,
  onRestored,
  onSize,
  onVisible,
}) {
  const sizes = new ResizeObserver(onSize)
  let gravity
  function loseContext(event) {
    event.preventDefault()
    onLost()
  }
  function followTilt({ beta, gamma }) {
    gravity = readGravity(beta, gamma) ?? gravity
  }
  function stopSizes() {
    sizes.disconnect()
  }
  sizes.observe(host)
  signal.addEventListener('abort', stopSizes)
  canvas.addEventListener('webglcontextlost', loseContext, { signal })
  canvas.addEventListener('webglcontextrestored', onRestored, { signal })
  globalThis.addEventListener('deviceorientation', followTilt, { signal })
  document.addEventListener('visibilitychange', onVisible, { signal })
  return () => gravity
}
