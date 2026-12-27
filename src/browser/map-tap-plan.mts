import type { MapPosition, MapTapPlan } from './map-tap-plan.types.mjs'

const TAP_DISTANCE_LIMIT = 16

export function describeMapTap(
  twoClicks: boolean,
  previous: MapPosition | null,
  point: MapPosition,
  hasPath: boolean,
): MapTapPlan {
  const isClose =
    previous !== null &&
    Math.hypot(point.x - previous.x, point.y - previous.y) < TAP_DISTANCE_LIMIT
  const confirm = twoClicks && isClose

  if (confirm && hasPath) {
    return { move: true, beginMovement: false, preview: false }
  }

  const beginMovement = confirm || !twoClicks
  const move = false
  const preview = !confirm

  return { move, beginMovement, preview }
}
