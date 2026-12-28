import type { LayoutPoint } from './mobile-layout.mjs'
import type { FrameScheduling, MapPan } from './mobile-motion.types.mjs'

function scheduleFrame(callback: () => void): void {
  requestAnimationFrame(callback)
}

export function coalesceViewportResize<Geometry>(
  read: () => Geometry,
  apply: (geometry: Geometry) => void,
  { schedule = scheduleFrame }: FrameScheduling = {},
): () => void {
  let pending = false
  let previousKey = ''

  function resize(): void {
    if (pending) {
      return
    }

    pending = true
    schedule(() => {
      pending = false
      const geometry = read()
      const geometryKey = JSON.stringify(geometry)
      if (geometryKey === previousKey) {
        return
      }

      previousKey = geometryKey
      apply(geometry)
    })
  }

  return resize
}

export function createMapPan(
  send: (delta: LayoutPoint) => void,
  { schedule = scheduleFrame }: FrameScheduling = {},
): MapPan {
  let remainderX = 0
  let remainderY = 0
  let pending = false
  let generation = 0

  function addDelta(deltaX: number, deltaY: number): void {
    remainderX += deltaX
    remainderY += deltaY
    if (pending) {
      return
    }

    pending = true
    const scheduledGeneration = generation
    schedule(() => {
      if (scheduledGeneration !== generation) {
        return
      }

      pending = false
      const delta = {
        x: Math.round(remainderX) || 0,
        y: Math.round(remainderY) || 0,
      }
      remainderX -= delta.x
      remainderY -= delta.y
      if (delta.x !== 0 || delta.y !== 0) {
        send(delta)
      }
    })
  }

  function cancel(): void {
    generation += 1
    pending = false
    remainderX = 0
    remainderY = 0
  }

  return { add: addDelta, cancel }
}
