import { groundAt, projectPoint } from '../maths/projection.mjs'
import { FIELD_CENTRE } from './battle-space.mjs'
import { troopBox } from './battle-troops.mjs'
const CENTRE = [FIELD_CENTRE.x, 0, FIELD_CENTRE.y]
const OUTSIDE = { x: -10_000, y: -10_000 }
function distanceTo(troop, camera) {
  return troopBox(troop, camera).distance
}
export function placeBattle(camera, troops, { width, height }) {
  const { distance: centreDistance } = projectPoint(CENTRE, camera)
  const scale = (camera.lens.x * width) / (2 * centreDistance)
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
    const left = shape.left * width
    const right = shape.right * width
    const upper = shape.top * height
    const bottom = shape.bottom * height
    return { name, left, right, top: upper, bottom }
  }
  const nearestLast = [...troops].sort(
    (first, second) => distanceTo(second, camera) - distanceTo(first, camera),
  )
  const areas = nearestLast.map(areaOf)
  return { scale, left: 0, top: 0, project, unproject, areas }
}
