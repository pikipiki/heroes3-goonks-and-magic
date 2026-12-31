import { FULL_TURN } from '../nature/seeded-chance.mjs'
import { addVector } from '../nature/vectors.mjs'
import { tintOf } from './spell-tints.mjs'
import type { Chance } from '../nature/nature.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'
import type {
  GrainKind,
  GrainRecipe,
  SpellTint,
  StagedSpell,
} from './spells.types.mjs'

export const NUMBERS_PER_GRAIN = 20

const ORIGIN: Vector = [0, 0, 0]
const GRAIN_KINDS: readonly GrainKind[] = ['spark', 'smoke', 'fleck']
const USUAL_TINTS: Readonly<Record<GrainKind, SpellTint>> = {
  spark: 'main',
  smoke: 'smoke',
  fleck: 'stone',
}
const LOOSE = { least: 0.55, most: 1.25 }

function grainNumbers(
  recipe: GrainRecipe,
  { colour, struck }: StagedSpell,
  place: Vector,
  chance: Chance,
): readonly number[] {
  const { kind, start = ORIGIN, spread = 0, tall = 0 } = recipe
  const { outward = 0, upward = 0, birth = 0, during = 0 } = recipe
  const { gravity = 0, drag = 0, turn = 0, stretch = 1 } = recipe
  const { tint = USUAL_TINTS[kind] } = recipe
  const { least, most } = LOOSE
  const bearing = chance(0, FULL_TURN)
  const reach = Math.sqrt(chance()) * spread
  const speed = chance(least, most) * outward
  const centre = addVector(place, start)
  const offset: Vector = [
    Math.cos(bearing) * reach,
    chance(0, tall),
    Math.sin(bearing) * reach,
  ]
  const born = struck + birth + chance(0, during)
  const life = recipe.life * chance(least, 1)
  const size = recipe.size * chance(least, most)

  const grainPlace = addVector(centre, offset)
  const acrossSpeed = Math.cos(bearing) * speed
  const upwardSpeed = upward * chance(least, most)
  const awaySpeed = Math.sin(bearing) * speed
  const shade = tintOf(colour, tint)
  const kindNumber = GRAIN_KINDS.indexOf(kind)
  const [centreAcross, , centreAway] = centre
  const flight = [
    ...grainPlace,
    born,
    acrossSpeed,
    upwardSpeed,
    awaySpeed,
    life,
  ]
  const look = [...shade, size, gravity, drag, turn, kindNumber]
  const swirl = [centreAcross, centreAway, stretch, chance()]

  return [...flight, ...look, ...swirl]
}

export function grainCount({ shape, places }: StagedSpell): number {
  const counts = shape.grains.map(({ count }) => count)

  return places.length * counts.reduce((total, count) => total + count, 0)
}

export function spellGrains(
  spell: StagedSpell,
  share: number,
  chance: Chance,
): readonly number[] {
  const { shape, places } = spell
  const numbers: number[] = []

  for (const place of places) {
    for (const recipe of shape.grains) {
      const wanted = Math.ceil(recipe.count * share)

      for (let index = 0; index < wanted; index += 1) {
        numbers.push(...grainNumbers(recipe, spell, place, chance))
      }
    }
  }

  return numbers
}
