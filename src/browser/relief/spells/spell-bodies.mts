import { FULL_TURN } from '../nature/seeded-chance.mjs'
import { addVector } from '../nature/vectors.mjs'
import { tintOf } from './spell-tints.mjs'
import type { Chance } from '../nature/nature.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'
import type { BodyKind, BodyRecipe, StagedSpell } from './spells.types.mjs'

export const NUMBERS_PER_BODY = 24

const ORIGIN: Vector = [0, 0, 0]
const SOLID_KINDS: readonly BodyKind[] = ['rock', 'crystal']
const BODY_KINDS: readonly BodyKind[] = [
  'rock',
  'flame',
  'crystal',
  'dome',
  'column',
  'bolt',
  'wave',
  'scorch',
  'circle',
  'comet',
]
const ARC_HEIGHT = 48
const ARC_SHAPE: BodyRecipe = { kind: 'bolt', size: [26, 0, 18], life: 0.55 }

function turned([across, upward, away]: Vector, bearing: number): Vector {
  const cosine = Math.cos(bearing)
  const sine = Math.sin(bearing)
  const turnedAcross = across * cosine - away * sine
  const turnedAway = across * sine + away * cosine

  return [turnedAcross, upward, turnedAway]
}

function pathOf(
  { kind, count = 1, path = ORIGIN, gather = 0 }: BodyRecipe,
  bearing: number,
): Vector {
  if (kind === 'bolt' && count > 1) {
    return turned(path, bearing)
  }

  return addVector(path, turned([1, 0, 0], bearing), gather)
}

function bodyNumbers(
  recipe: BodyRecipe,
  { colour, struck }: StagedSpell,
  place: Vector,
  chance: Chance,
): readonly (readonly number[])[] {
  const { kind, count = 1, start = ORIGIN, ring = 0, scatter = 0 } = recipe
  const { later = 0, birth = 0, arrival = 0, force = 1, tint = 'main' } = recipe
  const { size, life, turn = 0, lean = 0 } = recipe
  const first = chance(0, FULL_TURN)
  const copies = Array.from({ length: count }, (_none, index) => index)

  return copies.map((index) => {
    const bearing = first + (index / count) * FULL_TURN
    const away = turned([ring, 0, 0], bearing)
    const loose: Vector = [
      chance(-scatter, scatter),
      0,
      chance(-scatter, scatter),
    ]
    const centre = addVector(addVector(addVector(place, start), away), loose)
    const born = struck + birth + index * later
    const shapeNumber = BODY_KINDS.indexOf(kind)
    const path = pathOf(recipe, bearing)
    const shade = tintOf(colour, tint)
    const look = [shapeNumber, turn, chance(), lean]
    const heading = [Math.cos(bearing), Math.sin(bearing), 0, 0]
    const flight = [...centre, born, ...path, arrival]
    const matter = [...size, life, ...shade, force]

    return [...flight, ...matter, ...look, ...heading]
  })
}

function arcsBetween(places: readonly Vector[]): readonly BodyRecipe[] {
  const arcs: BodyRecipe[] = []
  let from: Vector | undefined

  for (const place of places) {
    if (from) {
      const start = addVector(from, [0, ARC_HEIGHT, 0])
      const path = addVector(place, from, -1)
      const birth = arcs.length / places.length / 2

      arcs.push({ ...ARC_SHAPE, start, path, birth })
    }

    from = place
  }

  return arcs
}

export function spellBodies(
  spell: StagedSpell,
  isSolid: boolean,
  chance: Chance,
): readonly number[] {
  const { shape, places } = spell
  const recipes = shape.bodies.filter(({ kind }) => {
    return SOLID_KINDS.includes(kind) === isSolid
  })
  const hasArcs = shape.hasArcs === true && !isSolid
  const arcs = hasArcs ? arcsBetween(places) : []
  const bodies: (readonly number[])[] = []

  for (const place of places) {
    for (const recipe of recipes) {
      bodies.push(...bodyNumbers(recipe, spell, place, chance))
    }
  }

  for (const joint of arcs) {
    bodies.push(...bodyNumbers(joint, spell, ORIGIN, chance))
  }

  return bodies.flat()
}
