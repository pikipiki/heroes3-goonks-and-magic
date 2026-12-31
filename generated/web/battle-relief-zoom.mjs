const WHOLE_FIELD = { scale: 1, x: 0, y: 0 }
const CLOSEST = 3
const CLOSE_VIEW = 1.7
const FINGERS = 2
const EASING = 0.25
const SETTLED = 0.002
const NARROWEST_SPREAD = 0.01
function limit(value, bound) {
  return Math.min(bound, Math.max(-bound, value))
}
function limitZoom({ scale, x: across, y: upward }) {
  const kept = Math.min(CLOSEST, Math.max(1, scale))
  const bound = kept - 1
  const boundedAcross = limit(across, bound)
  const boundedUpward = limit(upward, bound)
  return { scale: kept, x: boundedAcross, y: boundedUpward }
}
function zoomAround(zoom, centre, ratio) {
  const { scale } = limitZoom({ ...zoom, scale: zoom.scale * ratio })
  const change = scale / zoom.scale
  const across = centre.x - (centre.x - zoom.x) * change
  const upward = centre.y - (centre.y - zoom.y) * change
  return limitZoom({ scale, x: across, y: upward })
}
function ease(from, target) {
  const scale = from.scale + (target.scale - from.scale) * EASING
  const across = from.x + (target.x - from.x) * EASING
  const upward = from.y + (target.y - from.y) * EASING
  const isSettled = Math.abs(target.scale - scale) < SETTLED
  return isSettled ? target : { scale, x: across, y: upward }
}
function middleOf(points) {
  const [first = { x: 0, y: 0 }, last = first] = points
  const across = (first.x + last.x) / 2
  const upward = (first.y + last.y) / 2
  return { x: across, y: upward }
}
function spreadOf(points) {
  const [first = { x: 0, y: 0 }, last = first] = points
  const spread = Math.hypot(first.x - last.x, first.y - last.y)
  return Math.max(NARROWEST_SPREAD, spread)
}
function placeOf(event, scene) {
  const { left, top: upper, width, height } = scene.getBoundingClientRect()
  const across = ((event.clientX - left) / width) * 2 - 1
  const upward = 1 - ((event.clientY - upper) / height) * 2
  return { x: across, y: upward }
}
export function createBattleZoom() {
  const fingers = new Map()
  let followed
  let shown = WHOLE_FIELD
  let wanted
  function press(event, scene) {
    if (fingers.size < FINGERS) {
      fingers.set(event.pointerId, placeOf(event, scene))
    }
  }
  function move(event, scene) {
    if (!fingers.has(event.pointerId)) {
      if (event.buttons > 0) {
        press(event, scene)
      }
      return
    }
    const before = [...fingers.values()]
    fingers.set(event.pointerId, placeOf(event, scene))
    const after = [...fingers.values()]
    const start = middleOf(before)
    const finish = middleOf(after)
    const ratio = spreadOf(after) / spreadOf(before)
    const moved = {
      ...shown,
      x: shown.x + finish.x - start.x,
      y: shown.y + finish.y - start.y,
    }
    wanted = undefined
    shown = zoomAround(moved, finish, ratio)
  }
  function lift({ pointerId: finger }) {
    fingers.delete(finger)
  }
  function follow(scene) {
    if (followed === scene) {
      return
    }
    followed = scene
    scene.addEventListener('pointerdown', (event) => {
      press(event, scene)
    })
    scene.addEventListener('pointermove', (event) => {
      move(event, scene)
    })
    scene.addEventListener('pointerup', lift)
    scene.addEventListener('pointercancel', lift)
  }
  function showWhole() {
    wanted = WHOLE_FIELD
  }
  function approach({ x: across, y: upward }) {
    const fieldAcross = (across - shown.x) / shown.scale
    const fieldUpward = (upward - shown.y) / shown.scale
    wanted = limitZoom({
      scale: CLOSE_VIEW,
      x: -fieldAcross * CLOSE_VIEW,
      y: -fieldUpward * CLOSE_VIEW,
    })
  }
  function reset() {
    fingers.clear()
    wanted = undefined
    shown = WHOLE_FIELD
  }
  function next() {
    if (wanted) {
      shown = ease(shown, wanted)
      wanted = shown === wanted ? undefined : wanted
    }
    return shown
  }
  return { follow, approach, showWhole, reset, next }
}
