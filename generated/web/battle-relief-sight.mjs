import { FIELD_CENTRE } from './battle-sight-space.mjs'
const WHOLE_FIELD = {
  ...FIELD_CENTRE,
  scale: 1,
  turn: 0,
  tilt: 0,
}
const SCALES = { lowest: 0.6, highest: 3.4 }
const REACH = { x: 345, y: 250 }
const FULL_REACH_AT = 0.5
const FINGERS = 2
const EASING = 0.2
const SETTLED = 0.002
const NARROWEST_SPREAD = 24
const SLOP = 9
const TURN_SPEED = 0.22
const TILT_SPEED = 0.09
const TILTS = { lowest: -14, highest: 32 }
const FULL_TURN = 360
function within(value, lowest, highest) {
  return Math.min(highest, Math.max(lowest, value))
}
function limitSight(sight) {
  const scale = within(sight.scale, SCALES.lowest, SCALES.highest)
  const share = within((scale - 1) / FULL_REACH_AT, 0, 1)
  const reach = { x: REACH.x * share, y: REACH.y * share }
  const across = within(sight.x - FIELD_CENTRE.x, -reach.x, reach.x)
  const away = within(sight.y - FIELD_CENTRE.y, -reach.y, reach.y)
  const point = { x: FIELD_CENTRE.x + across, y: FIELD_CENTRE.y + away }
  return { ...sight, ...point, scale }
}
function closestTurn(from, target) {
  const difference = (target - from) % FULL_TURN
  const isTooFar = Math.abs(difference) > FULL_TURN / 2
  return isTooFar ? difference - Math.sign(difference) * FULL_TURN : difference
}
function ease(from, target) {
  const turnLeft = closestTurn(from.turn, target.turn)
  const scale = from.scale + (target.scale - from.scale) * EASING
  const across = from.x + (target.x - from.x) * EASING
  const away = from.y + (target.y - from.y) * EASING
  const turn = from.turn + turnLeft * EASING
  const tilt = from.tilt + (target.tilt - from.tilt) * EASING
  const isNear = Math.hypot(target.x - across, target.y - away) < 1
  const isTurned = Math.abs(turnLeft) + Math.abs(target.tilt - tilt) < 1
  const isSettled = Math.abs(target.scale - scale) < SETTLED
  const isThere = isNear && isTurned && isSettled
  return isThere ? target : { x: across, y: away, scale, turn, tilt }
}
function middleOf(points) {
  const [first = { x: 0, y: 0 }, last = first] = points
  const across = (first.x + last.x) / 2
  const down = (first.y + last.y) / 2
  return { x: across, y: down }
}
function spreadOf(points) {
  const [first = { x: 0, y: 0 }, last = first] = points
  const spread = Math.hypot(first.x - last.x, first.y - last.y)
  return Math.max(NARROWEST_SPREAD, spread)
}
export function scenePlace(event, scene) {
  const { left, top: upper } = scene.getBoundingClientRect()
  const across = event.clientX - left
  const down = event.clientY - upper
  return { x: across, y: down }
}
function pinched(sight, before, after, { unproject }) {
  const start = unproject(middleOf(before))
  const held = unproject(middleOf(after))
  const wanted = sight.scale * (spreadOf(after) / spreadOf(before))
  const scale = within(wanted, SCALES.lowest, SCALES.highest)
  const ratio = scale / sight.scale
  const across = sight.x + start.x - held.x
  const away = sight.y + start.y - held.y
  return limitSight({
    ...sight,
    scale,
    x: start.x + (across - start.x) / ratio,
    y: start.y + (away - start.y) / ratio,
  })
}
function turned(sight, distance, limits) {
  const wantedTurn = sight.turn - distance.x * TURN_SPEED
  const wantedTilt = sight.tilt + distance.y * TILT_SPEED
  const turn = limits
    ? within(wantedTurn, limits.lowest, limits.highest)
    : wantedTurn % FULL_TURN
  const tilt = within(wantedTilt, TILTS.lowest, TILTS.highest)
  return { ...sight, turn, tilt }
}
function isOnTarget({ x: across, y: down }, { guide }, placement) {
  const area = placement?.areas.find(({ name }) => name === guide?.target)
  if (!area) {
    return false
  }
  const isAcross = across > area.left && across < area.right
  return isAcross && down > area.top && down < area.bottom
}
function createSightMotion() {
  let shown = WHOLE_FIELD
  let wanted
  let kept
  function read() {
    return shown
  }
  function change(sight) {
    wanted = undefined
    shown = sight
  }
  function showWhole() {
    kept = undefined
    wanted = WHOLE_FIELD
  }
  function approach({ x: across, y: away }, scale, turnBy = 0) {
    const isFirst = !kept
    kept ??= wanted ?? shown
    const turn = kept.turn + turnBy
    const seen = isFirst ? { ...shown, turn } : (wanted ?? shown)
    wanted = limitSight({ ...seen, x: across, y: away, scale })
  }
  function stepBack() {
    wanted = kept
    kept = undefined
  }
  function reset() {
    kept = undefined
    change(WHOLE_FIELD)
  }
  function next() {
    if (wanted) {
      shown = ease(shown, wanted)
      wanted = shown === wanted ? undefined : wanted
    }
    return shown
  }
  return { read, change, approach, stepBack, showWhole, reset, next }
}
export function createBattleSight() {
  const motion = createSightMotion()
  const fingers = new Map()
  let followed
  let placement
  let rules = { limits: undefined, guide: undefined }
  let isGuiding = false
  let travelled = 0
  function press(event, scene) {
    if (fingers.size < FINGERS) {
      const place = scenePlace(event, scene)
      travelled = 0
      isGuiding = isOnTarget(place, rules, placement)
      fingers.set(event.pointerId, place)
    }
  }
  function drag(from, place) {
    const across = place.x - from.x
    const down = place.y - from.y
    travelled += Math.hypot(across, down)
    if (travelled <= SLOP) {
      return
    }
    if (isGuiding && placement) {
      rules.guide?.lead(placement.unproject(place))
    } else {
      const distance = { x: across, y: down }
      motion.change(turned(motion.read(), distance, rules.limits))
    }
  }
  function move(event, scene) {
    const from = fingers.get(event.pointerId)
    if (!from) {
      if (event.buttons > 0) {
        press(event, scene)
      }
      return
    }
    const before = [...fingers.values()]
    const place = scenePlace(event, scene)
    fingers.set(event.pointerId, place)
    if (fingers.size < FINGERS) {
      drag(from, place)
    } else if (placement) {
      const after = [...fingers.values()]
      motion.change(pinched(motion.read(), before, after, placement))
    }
  }
  function lift({ pointerId: finger }) {
    fingers.delete(finger)
  }
  function follow(scene, next) {
    rules = next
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
  function observe(next) {
    placement = next
  }
  function reset() {
    fingers.clear()
    motion.reset()
  }
  return { ...motion, follow, observe, reset }
}
