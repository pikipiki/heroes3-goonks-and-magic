import { groundAt } from '../maths/projection.mjs'
import { thingBox } from './map-things.mjs'
const PIXEL_BYTES = 4
const ALPHA = 3
const SOLID = 96
const LEAST_OPACITY = 0.5
export function mapGroundAt(point, camera) {
  const ground = groundAt(point, camera)
  if (!ground) {
    return undefined
  }
  const [across, , down] = ground
  return { x: across, y: down }
}
function touchedPlace(thing, point, camera) {
  const { sprite, flat } = thing
  const shape = thingBox(thing, camera)
  const acrossShare = (point.x - shape.left) / (shape.right - shape.left)
  const downShare = (point.y - shape.top) / (shape.bottom - shape.top)
  const column = Math.floor(acrossShare * sprite.width)
  const line = Math.floor(downShare * sprite.height)
  const isAcross = column >= 0 && column < sprite.width
  const isDown = line >= 0 && line < sprite.height
  if (!isAcross || !isDown) {
    return undefined
  }
  const index = (line * sprite.width + column) * PIXEL_BYTES + ALPHA
  const isSolid = (sprite.pixels[index] ?? 0) > SOLID
  return isSolid ? { x: flat.x + column, y: flat.y + line } : undefined
}
export function pickMapPlace(point, camera, standing, opacities) {
  const nearestFirst = [...standing].reverse()
  for (const thing of nearestFirst) {
    const opacity = opacities.get(thing.name) ?? 1
    const place =
      opacity > LEAST_OPACITY ? touchedPlace(thing, point, camera) : undefined
    if (place) {
      return place
    }
  }
  return mapGroundAt(point, camera)
}
