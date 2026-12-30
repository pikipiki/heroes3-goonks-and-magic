import { pointOn } from './town-plan.mjs'
import { EYE_HEIGHT } from './town-space.mjs'
import type { Spark } from './town-sparks.types.mjs'
import type { Colour, DayLight, Vector } from '../contracts/relief.types.mjs'
import type {
  TownItem,
  TownScene,
  TownScenery,
} from '../contracts/town.types.mjs'

const NUMBERS_PER_SPARK = 8
const COLOUR_PLACE = 4
const SOLID_PLACE = 7
const PUFF_COUNT = 14
const PUFF_LIFE = 3.8
const PUFF_ACROSS = 15
const PUFF_RISE = 46
const PUFF_SIZE = 15
const PUFF_GROWTH = 5
const PUFF_STRENGTH = 0.3
const PUFF_FADE = 1.6
const FLY_COUNT = 70
const FLY_NEAR = 1500
const FLY_DEPTH = 5200
const FLY_WIDTH = 0.36
const FLY_DRIFT = 0.008
const FLY_LOW = 30
const FLY_HEIGHT = 260
const FLY_SWAY = 28
const FLY_BLINK = 1.7
const FLY_NIGHT_SIZE = 7
const FLY_DAY_SIZE = 5
const DUST_LIGHT = 0.2
const FLY_COLOUR: Colour = [1.5, 2.1, 0.3]
const SHUFFLES = { across: 12.9898, away: 78.233, upward: 37.719 }
const HALF = 0.5
const SUN_IN_SMOKE = 0.1

function shuffle(index: number, factor: number): number {
  return (index * factor) % 1
}

function tint([redPart, green, blue]: Colour, strength: number): Colour {
  return [redPart * strength, green * strength, blue * strength]
}

function puffs(
  building: TownItem,
  chimney: { readonly x: number; readonly y: number },
  { shadeColour, sunColour }: DayLight,
  time: number,
): readonly Spark[] {
  const [across, upward, away] = pointOn(building, chimney)
  const enlargement = away / EYE_HEIGHT
  const [redPart, green, blue] = shadeColour

  return Array.from({ length: PUFF_COUNT }, (_empty, index) => {
    const progress = (time / PUFF_LIFE + index / PUFF_COUNT) % 1
    const rise = progress * PUFF_LIFE * enlargement
    const fade =
      Math.min(1, (1 - progress) * PUFF_FADE) *
      Math.min(1, progress * PUFF_FADE)
    const smoke: Colour = [
      redPart * HALF + sunColour[0] * SUN_IN_SMOKE,
      green * HALF + sunColour[1] * SUN_IN_SMOKE,
      blue * HALF + sunColour[2] * SUN_IN_SMOKE,
    ]
    const place: Vector = [
      across + rise * PUFF_ACROSS,
      upward + rise * PUFF_RISE,
      away - 2,
    ]
    const size = PUFF_SIZE * enlargement * (1 + progress * PUFF_GROWTH)
    const colour = tint(smoke, fade)
    const solid = PUFF_STRENGTH * fade

    return { place, size, colour, solid }
  })
}

function firefly(
  index: number,
  { night, sunColour }: DayLight,
  time: number,
): Spark {
  const isNight = night > HALF
  const away = FLY_NEAR + shuffle(index, SHUFFLES.away) ** 2 * FLY_DEPTH
  const start = shuffle(index, SHUFFLES.across) * 2
  const across = ((start + time * FLY_DRIFT) % 2) - 1
  const sway = Math.sin(time * HALF + index) * FLY_SWAY
  const upward = FLY_LOW + shuffle(index, SHUFFLES.upward) * FLY_HEIGHT
  const blink = Math.max(0, Math.sin(time * FLY_BLINK + index))
  const colour = isNight ? tint(FLY_COLOUR, blink) : tint(sunColour, DUST_LIGHT)
  const place: Vector = [across * away * FLY_WIDTH + sway, upward + sway, away]
  const size = isNight ? FLY_NIGHT_SIZE : FLY_DAY_SIZE

  return {
    place,
    size,
    colour,
    solid: 0,
  }
}

export function sparksOf(
  { items, light }: TownScene,
  { smoke }: TownScenery,
  time: number,
): Float32Array {
  const flies = Array.from({ length: FLY_COUNT }, (_empty, index) =>
    firefly(index, light, time),
  )
  const smokes = items.flatMap((building) => {
    const chimney = smoke[building.site]

    return chimney ? puffs(building, chimney, light, time) : []
  })
  const sparks = [...smokes, ...flies]
  const numbers = new Float32Array(sparks.length * NUMBERS_PER_SPARK)

  for (const [index, spark] of sparks.entries()) {
    const start = index * NUMBERS_PER_SPARK

    numbers.set([...spark.place, spark.size], start)
    numbers.set(spark.colour, start + COLOUR_PLACE)
    numbers[start + SOLID_PLACE] = spark.solid
  }

  return numbers
}
