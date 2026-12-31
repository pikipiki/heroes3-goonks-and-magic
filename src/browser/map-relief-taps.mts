import { missingDistance, touchOf } from './map-relief-touch.mjs'
import type {
  MapTap,
  MapTapReceiver,
  MapTouches,
  MapTouchScene,
} from './map-relief-touch.types.mjs'
import type { LayoutPoint } from './mobile-layout.mjs'

const TAP_PATIENCE = 1200

function distance(from: LayoutPoint, towards: LayoutPoint): LayoutPoint {
  const across = towards.x - from.x
  const down = towards.y - from.y

  return { x: across, y: down }
}

function groundDistance(
  scene: MapTouchScene,
  from: LayoutPoint,
  towards: LayoutPoint,
): LayoutPoint | undefined {
  const { size } = scene
  const start = scene.map.ground(from, size)
  const finish = scene.map.ground(towards, size)

  if (!start || !finish) {
    return undefined
  }

  const { x: across, y: down } = distance(start, finish)
  const { scale } = scene.layout

  const shownAcross = across * scale
  const shownDown = down * scale

  return { x: shownAcross, y: shownDown }
}

function sendTap(
  { place, held, receiver }: MapTap,
  scene: MapTouchScene,
): boolean {
  if (missingDistance(place, scene)) {
    return false
  }

  receiver.onTap(touchOf(place, scene), held)

  return true
}

export function createMapTouches(
  sceneNow: () => MapTouchScene | undefined,
): MapTouches {
  let waiting: MapTap | undefined

  function finish(): void {
    const scene = sceneNow()

    if (waiting && scene) {
      const isOver = performance.now() > waiting.until

      const isDone = sendTap(waiting, scene) || isOver

      waiting = isDone ? undefined : waiting
    }
  }

  function tapAt(
    point: LayoutPoint,
    held: boolean,
    receiver: MapTapReceiver,
  ): void {
    const scene = sceneNow()

    if (!scene) {
      receiver.onTap(point, held)

      return
    }

    const place = scene.map.pick(point, scene.size)

    if (!place) {
      return
    }

    const until = performance.now() + TAP_PATIENCE
    const wanted = { place, held, until, receiver }
    const missing = missingDistance(place, scene)

    if (missing) {
      const { scale } = scene.layout

      waiting = wanted
      receiver.onDrag(-missing.x * scale, -missing.y * scale)
    } else {
      waiting = undefined
      sendTap(wanted, scene)
    }
  }

  function drag(from: LayoutPoint, towards: LayoutPoint): LayoutPoint {
    const scene = sceneNow()

    return (
      (scene && groundDistance(scene, from, towards)) ?? distance(from, towards)
    )
  }

  return { tapAt, drag, finish }
}
