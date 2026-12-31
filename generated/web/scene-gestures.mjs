import { mapRelief } from './shown-map-relief.mjs'
import {
  localPointer,
  sameTouchGeometry,
  touchGeometry,
} from './touch-geometry.mjs'
const slop = 9
const holdTime = 550
const fingers = 2
const range = (values) => Math.max(...values) - Math.min(...values)
function spread(pointers) {
  const points = [...pointers.values()]
  return Math.hypot(
    range(points.map((point) => point.x)),
    range(points.map((point) => point.y)),
  )
}
function releaseCapture(scene, finger) {
  try {
    if (scene.hasPointerCapture(finger)) scene.releasePointerCapture(finger)
  } catch {
    return
  }
}
const contact = ({ scene, getPaintedGeometry }, event) =>
  sameTouchGeometry(scene, getPaintedGeometry())
    ? localPointer(scene, event)
    : null
function stop(session) {
  session.gesture = null
  session.distance = 0
}
function press(session, event) {
  const { options, pointers } = session
  const { scene } = options
  event.preventDefault()
  if (!options.acceptsTouch() || pointers.size >= fingers) return
  const point = contact(options, event)
  if (!point) return
  scene.setPointerCapture(event.pointerId)
  pointers.set(event.pointerId, point)
  if (pointers.size === fingers) {
    session.distance = spread(pointers)
    session.gesture = null
    return
  }
  session.gesture = {
    start: point,
    last: point,
    time: Date.now(),
    moved: false,
    geometry: touchGeometry(scene),
  }
}
function pinch(session) {
  const { options, pointers, distance } = session
  if (!options.canPinch()) return
  const next = spread(pointers)
  if (distance > 0) options.onPinch(next, distance)
  session.distance = next
}
function drag({ canDrag, onDrag }, gesture, point) {
  const { start, last } = gesture
  if (Math.hypot(point.x - start.x, point.y - start.y) > slop)
    gesture.moved = true
  if (!canDrag()) return
  gesture.last = point
  if (gesture.moved) {
    const distance = mapRelief.drag(last, point)
    onDrag(distance.x, distance.y)
  }
}
function move(session, event) {
  const { options, pointers, gesture } = session
  if (!pointers.has(event.pointerId)) return
  const point = contact(options, event)
  if (!point) {
    options.onLost()
    return
  }
  pointers.set(event.pointerId, point)
  if (pointers.size === fingers) pinch(session)
  else if (gesture && options.isPainted()) drag(options, gesture, point)
}
function lift(session, event) {
  const { options, pointers, gesture } = session
  if (!pointers.delete(event.pointerId)) return
  session.distance = 0
  const point =
    gesture &&
    options.isPainted() &&
    sameTouchGeometry(options.scene, gesture.geometry)
      ? contact(options, event)
      : null
  if (!gesture || !point) {
    options.onLost()
    return
  }
  session.gesture = null
  if (!gesture.moved) {
    mapRelief.tapAt(point, Date.now() - gesture.time > holdTime, options)
  }
}
export function connectSceneGestures(options) {
  const { scene } = options
  const session = {
    options,
    pointers: new Map(),
    gesture: null,
    distance: 0,
  }
  scene.addEventListener('pointerdown', (event) => press(session, event))
  scene.addEventListener('pointermove', (event) => move(session, event))
  scene.addEventListener('pointerup', (event) => lift(session, event))
  scene.addEventListener('pointercancel', (event) => {
    if (session.pointers.delete(event.pointerId)) stop(session)
  })
  window.addEventListener('goonk-second-touch', () => {
    if (session.gesture) session.gesture.moved = true
  })
  return {
    release() {
      for (const finger of session.pointers.keys())
        releaseCapture(scene, finger)
      session.pointers.clear()
      stop(session)
    },
  }
}
