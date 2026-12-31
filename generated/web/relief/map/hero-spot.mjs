import { hasKind, THING } from './map-space.mjs'
import { thingBox } from './map-things.mjs'
const FAR_AWAY = -9999
const NOWHERE = { across: FAR_AWAY, upward: FAR_AWAY, radius: 1 }
export function heroSpotIn(standing, camera, size) {
  const hero = standing.find(({ kind }) => hasKind(kind, THING.active))
  if (!hero) {
    return NOWHERE
  }
  const { left, right, top: upper, bottom } = thingBox(hero, camera)
  const across = ((left + right) / 2) * size.width
  const upward = (1 - (upper + bottom) / 2) * size.height
  const radius = (bottom - upper) * size.height
  return { across, upward, radius }
}
