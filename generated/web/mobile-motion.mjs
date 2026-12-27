function scheduleFrame(callback) {
  requestAnimationFrame(callback)
}
export function coalesceViewportResize(
  read,
  apply,
  { schedule = scheduleFrame } = {},
) {
  let pending = false
  let previousKey = ''
  function resize() {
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
export function createMapPan(send, { schedule = scheduleFrame } = {}) {
  let remainderX = 0
  let remainderY = 0
  let pending = false
  let generation = 0
  function addDelta(deltaX, deltaY) {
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
  function cancel() {
    generation += 1
    pending = false
    remainderX = 0
    remainderY = 0
  }
  return { add: addDelta, cancel }
}
