import type { DeviceWatch } from '../contracts/graphics.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'
import { readGravity } from '../maths/tilt.mjs'

export function watchDevice({
  canvas,
  host,
  signal,
  onLost,
  onRestored,
  onSize,
  onVisible,
}: DeviceWatch): () => Vector | undefined {
  const sizes = new ResizeObserver(onSize)
  let gravity: Vector | undefined

  function loseContext(event: Event): void {
    event.preventDefault()
    onLost()
  }

  function followTilt({ beta, gamma }: DeviceOrientationEvent): void {
    gravity = readGravity(beta, gamma) ?? gravity
  }

  function stopSizes(): void {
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
