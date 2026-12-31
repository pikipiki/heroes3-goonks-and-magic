import { groundAt, projectPoint } from '../maths/projection.mjs'
import { FIELD_CENTRE } from './battle-space.mjs'
import { hidingTroops, troopBox } from './battle-troops.mjs'
const CENTRE = [FIELD_CENTRE.x, 0, FIELD_CENTRE.y]
const SCREEN_CENTRE = { x: 0.5, y: 0.5 }
const SCALES = { lowest: 0.55, highest: 1.25 }
const OUTSIDE = { x: -10_000, y: -10_000 }
function distanceTo(troop, camera) {
  return troopBox(troop, camera).distance
}
export function placeBattle(
  camera,
  { troops, kept, isFilmed },
  { width, height },
) {
  const seen = groundAt(SCREEN_CENTRE, camera) ?? CENTRE
  const { distance: centreDistance } = projectPoint(seen, camera)
  const wanted = (camera.lens.x * width) / (2 * centreDistance)
  const hiding = hidingTroops(troops, kept, camera)
  const scale = Math.min(SCALES.highest, Math.max(SCALES.lowest, wanted))
  function project(point) {
    const place = projectPoint([point.x, 0, point.y], camera)
    const across = place.x * width
    const down = place.y * height
    return { x: across, y: down }
  }
  function unproject(point) {
    const share = { x: point.x / width, y: point.y / height }
    const ground = groundAt(share, camera)
    if (!ground) {
      return OUTSIDE
    }
    const [across, , away] = ground
    return { x: across, y: away }
  }
  function areaOf(troop) {
    const shape = troopBox(troop, camera)
    const { name } = troop
    const isHidden = isFilmed && hiding.has(troop)
    const left = shape.left * width
    const right = shape.right * width
    const upper = shape.top * height
    const bottom = shape.bottom * height
    return { name, isHidden, left, right, top: upper, bottom }
  }
  const nearestLast = [...troops].sort(
    (first, second) => distanceTo(second, camera) - distanceTo(first, camera),
  )
  const areas = nearestLast.map(areaOf)
  return { scale, left: 0, top: 0, project, unproject, areas }
}
