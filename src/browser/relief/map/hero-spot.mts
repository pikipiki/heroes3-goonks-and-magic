import { hasKind, THING } from './map-space.mjs'
import { thingBox } from './map-things.mjs'
import type { PixelSize } from '../contracts/graphics.types.mjs'
import type { CameraFrame } from '../contracts/relief.types.mjs'
import type { HeroSpot } from './hero-spot.types.mjs'
import type { PlacedThing } from './map-world.types.mjs'

const FAR_AWAY = -9999
const NOWHERE: HeroSpot = { across: FAR_AWAY, upward: FAR_AWAY, radius: 1 }

export function heroSpotIn(
  standing: readonly PlacedThing[],
  camera: CameraFrame,
  size: PixelSize,
): HeroSpot {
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
