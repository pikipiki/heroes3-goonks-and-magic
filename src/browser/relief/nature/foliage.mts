import { FULL_TURN } from './seeded-chance.mjs'
import { addVector, crossVector, directionOf, unitVector } from './vectors.mjs'
import type { FoliageTuft } from './foliage.types.mjs'
import type { LandCard, LandPen } from './nature.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'

const RISE = 0.25
const TILT = { least: -0.6, most: 1.2, share: 0.8 }
const SIZES = { least: 0.8, most: 1.25 }
const DEPTH = { heart: 0.34, edge: 0.66 }
const HEIGHT = { lower: 0.72, more: 0.36 }
const WINDS: LandCard['winds'] = [0.5, 0.7]

export function drawFoliage(
  { chance, card }: LandPen,
  { place, middle, radius, size }: FoliageTuft,
): void {
  const [outAcross, outUpward, outAway] = addVector(place, middle, -1)
  const lifted: Vector = [outAcross, outUpward + radius * RISE, outAway]
  const facing = unitVector(lifted)
  const wander = directionOf(
    chance(0, FULL_TURN),
    chance(TILT.least, TILT.most),
  )
  const plane = unitVector(addVector(facing, wander, TILT.share))
  const spin = directionOf(chance(0, FULL_TURN), chance(-1, 1))
  const side = unitVector(crossVector(plane, spin))
  const upward = crossVector(plane, side)
  const half = size * chance(SIZES.least, SIZES.most)
  const reach = Math.hypot(outAcross, outUpward, outAway) / radius
  const depth = Math.min(1, reach)
  const height = Math.min(1, Math.max(0, outUpward / radius / 2 + 1 / 2))
  const dark = DEPTH.heart + DEPTH.edge * depth * depth
  const shade = dark * (HEIGHT.lower + HEIGHT.more * height)

  function cornerAt(across: number, along: number): Vector {
    return addVector(
      addVector(place, side, across * half),
      upward,
      along * half,
    )
  }

  card({
    corners: [
      cornerAt(-1, -1),
      cornerAt(1, -1),
      cornerAt(1, 1),
      cornerAt(-1, 1),
    ],
    facing,
    shades: [shade, shade],
    winds: WINDS,
  })
}
