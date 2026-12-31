import { shapeOf } from './sprite-shape.mjs'
import type { MapSprite, PlacedThing } from './map-world.types.mjs'
import type { VolcanoVent } from './volcanoes.types.mjs'

export const NUMBERS_PER_PUFF = 8
export const PUFFS = { high: 16, light: 9 }

const NO_CUT = 0
const SEEDS = 7.31
const LOW_CRATER = { across: 31, height: 26, cutAt: NO_CUT, size: 0.7 }
const LAVA_CONE = { across: 37, height: 49, cutAt: NO_CUT, size: 0.7 }
const TWIN_PEAKS = { across: 18, height: 53, cutAt: 57, size: 0.75 }
const LAVA_MOUNTAIN = { across: 42, height: 47, cutAt: NO_CUT, size: 0.9 }
const GREAT_VOLCANO = { across: 56, height: 66, cutAt: 74, size: 1.4 }
const VOLCANO_SHAPES: ReadonlyMap<number, VolcanoVent> = new Map([
  [672541, LOW_CRATER],
  [24992, LAVA_CONE],
  [819359, TWIN_PEAKS],
  [250362, LAVA_MOUNTAIN],
  [428522, GREAT_VOLCANO],
  [411109, GREAT_VOLCANO],
])

export function ventOf(
  sprite: MapSprite,
  volcanoes = VOLCANO_SHAPES,
): VolcanoVent | undefined {
  const shape = shapeOf(sprite)
  const known = shape && volcanoes.get(shape.code)

  if (!known) {
    return undefined
  }

  const below = sprite.height - shape.bottom
  const across = shape.left + known.across - sprite.width / 2
  const height = known.height + below
  const cutAt = known.cutAt > 0 ? known.cutAt + below : NO_CUT

  return { across, height, cutAt, size: known.size }
}

export function heightOver(
  { foot, flat, sprite }: PlacedThing,
  height: number,
): number {
  return foot.y - flat.y - sprite.height + height
}

export function packSmoke(
  standing: readonly PlacedThing[],
  opacities: ReadonlyMap<number, number>,
  puffs: number,
): Float32Array {
  const numbers: number[] = []

  for (const thing of standing) {
    const { name, foot, opacity, sprite } = thing
    const { vent } = sprite

    if (vent) {
      const shown = opacity * (opacities.get(name) ?? 1)
      const over = heightOver(thing, vent.height)

      for (let puff = 0; puff < puffs; puff += 1) {
        const seed = ((foot.x + puff) * SEEDS) % 1

        numbers.push(foot.x, foot.y, vent.across, over)
        numbers.push(vent.size, shown, puff / puffs, seed)
      }
    }
  }

  return new Float32Array(numbers)
}
