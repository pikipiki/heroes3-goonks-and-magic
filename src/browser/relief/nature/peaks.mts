import { FULL_TURN, spaceNoise } from './seeded-chance.mjs'
import { addVector, directionOf } from './vectors.mjs'
import { tintOf } from './land-tints.mjs'
import type { Flora, LandPen, LandSpot } from './nature.types.mjs'
import type { RockSize } from './rocks.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'

const LARGEST_SEED = 90
const ROCK_CHANGE = 0.08
const PEAK = {
  around: 12,
  along: 10,
  lean: 0.14,
  widening: 1.35,
  least: 0.8,
  bump: 0.45,
  bumpSize: 1.4,
  bumpHeight: 34,
  foot: 9,
  depth: 5,
  picture: 50,
}
const CRYSTAL = {
  sides: 6,
  shoulder: 0.75,
  foot: 0.8,
  lean: 0.35,
  glow: 0.8,
  depth: 4,
}
const CRYSTAL_SHADE = { lower: 0.6, peak: 1.3 }

export function drawPeak(
  { chance, useInk, shape }: LandPen,
  { across, away }: LandSpot,
  { radius, height }: RockSize,
  flora: Flora,
): void {
  const { around, along, bumpSize, lean } = PEAK
  const start = chance(0, LARGEST_SEED)
  const leanAcross = chance(-lean, lean)
  const leanAway = chance(-lean, lean)

  function placeAt(turn: number, descent: number): Vector {
    const [outward, , back] = directionOf(turn * FULL_TURN)
    const rise = height * (1 - descent)
    const swell = spaceNoise(
      outward * bumpSize + start,
      back * bumpSize,
      rise / PEAK.bumpHeight,
    )
    const cone = descent ** PEAK.widening * (PEAK.least + PEAK.bump * swell)
    const reach = radius * (cone + descent ** PEAK.foot / 2)
    const placeAcross = across + leanAcross * rise + outward * reach
    const placeAway = away + leanAway * rise + back * reach

    return [placeAcross, rise - PEAK.depth, placeAway]
  }

  useInk({ material: 'rock', colour: tintOf(chance, flora.rock, ROCK_CHANGE) })
  shape({ around, along, placeAt, repeat: [2, height / PEAK.picture] })
}

export function drawCrystal(
  { chance, useInk, quad }: LandPen,
  { across, away }: LandSpot,
  { radius, height }: RockSize,
  flora: Flora,
): void {
  const { sides, shoulder, foot, lean, glow, depth } = CRYSTAL
  const firstTurn = chance(0, FULL_TURN)
  const slope: Vector = [chance(-lean, lean), 1, chance(-lean, lean)]
  const base: Vector = [across, -depth, away]
  const middle = addVector(base, slope, height * shoulder)
  const peak = addVector(base, slope, height)

  useInk({
    material: 'plain',
    colour: tintOf(chance, flora.crystal),
    glow,
    cover: 0,
  })

  for (let side = 0; side < sides; side += 1) {
    const turn = firstTurn + (side * FULL_TURN) / sides
    const left = directionOf(turn)
    const right = directionOf(turn + FULL_TURN / sides)
    const facing = directionOf(turn + FULL_TURN / sides / 2)
    const lowerLeft = addVector(base, left, radius * foot)
    const lowerRight = addVector(base, right, radius * foot)
    const upperLeft = addVector(middle, left, radius)
    const upperRight = addVector(middle, right, radius)
    const { lower, peak: tipShade } = CRYSTAL_SHADE

    quad([
      { place: lowerLeft, facing, across: 0, down: 1, shade: lower },
      { place: lowerRight, facing, across: 1, down: 1, shade: lower },
      { place: upperRight, facing, across: 1, down: 0 },
      { place: upperLeft, facing, across: 0, down: 0 },
    ])
    quad([
      { place: upperLeft, facing, across: 0, down: 1 },
      { place: upperRight, facing, across: 1, down: 1 },
      { place: peak, facing, across: 1, down: 0, shade: tipShade },
      { place: peak, facing, across: 0, down: 0, shade: tipShade },
    ])
  }
}
