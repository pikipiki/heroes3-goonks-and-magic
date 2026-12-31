import { shapeOf } from './sprite-shape.mjs'
import type { MapSprite } from './map-world.types.mjs'

const WATER_DELTAS = [545292, 720184, 417564, 298757]
const ICE_DELTAS = [16040, 560911, 458460, 190645]
const LAVA_DELTAS = [51383, 335399, 51634, 989702]
const MUD_DELTAS = [248524, 448088, 612988, 301242]
const FROZEN_LAKES = [520233, 915364, 726356]
const DIRT_AND_GRASS_LAKES = [471002, 83447, 977216, 201427, 824826, 465080]
const OTHER_LAKES = [207830, 951390, 563344, 83264, 623912, 242110, 455603]
const LYING_SHAPES: ReadonlySet<number> = new Set([
  ...WATER_DELTAS,
  ...ICE_DELTAS,
  ...LAVA_DELTAS,
  ...MUD_DELTAS,
  ...FROZEN_LAKES,
  ...DIRT_AND_GRASS_LAKES,
  ...OTHER_LAKES,
])

export function isLyingSprite(
  sprite: MapSprite,
  shapes = LYING_SHAPES,
): boolean {
  const shape = shapeOf(sprite)

  return shape !== undefined && shapes.has(shape.code)
}
