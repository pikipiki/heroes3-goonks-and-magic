import { FULL_TURN, spaceNoise } from './seeded-chance.mjs'
import { addVector, directionOf, dotVector } from './vectors.mjs'
import { tintOf } from './land-tints.mjs'
import type { Chance, Flora, LandPen, LandSpot } from './nature.types.mjs'
import type { RockCut, RockSize } from './rocks.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'

const LARGEST_SEED = 90
const ROCK_CHANGE = 0.08
const BOULDER = {
  around: 14,
  along: 9,
  cuts: 8,
  cutRise: { least: -0.2, most: 1.3 },
  cutDepth: { least: 0.62, most: 0.92 },
  top: Math.PI / 2,
  descent: 2.2,
  least: 0.8,
  bump: { size: 1.6, height: 0.5 },
  grain: { size: 4.5, height: 0.16 },
  picture: { across: 22, down: 40 },
  touching: 0.05,
}
const CLIFF = {
  around: 20,
  along: 14,
  cuts: 7,
  cutDepth: { least: 0.66, most: 0.95 },
  steps: 5,
  stepRise: 2.6,
  roof: 0.17,
  depth: 4,
  picture: { across: 34, down: 90 },
  sides: 3,
  rubble: 4,
}
const CLIFF_FORM = {
  roofReach: 3,
  wallReach: 0.54,
  wallMore: 0.46,
  stepShare: 0.55,
  bump: { least: 0.72, height: 0.62, size: 1.6, down: 2.6 },
  grain: { height: 0.14, size: 5, down: 9 },
  cutLeast: 0.5,
  cutMore: 0.55,
  touching: 0.1,
  roofHeight: 0.97,
  roofBump: 0.16,
  roofFall: 0.5,
  wallHeight: 0.84,
  wallBump: 0.2,
}
const CLIFF_SIDE = {
  away: 0.8,
  least: 0.4,
  most: 0.72,
  low: 0.35,
  high: 0.8,
}
const RUBBLE = {
  away: 1.25,
  least: 0.12,
  most: 0.26,
  flat: 0.7,
  tall: 1.2,
}

function cutsOf(
  chance: Chance,
  count: number,
  depth: { readonly least: number; readonly most: number },
  riseAt: () => number,
): readonly RockCut[] {
  return Array.from({ length: count }, () => {
    const heading = directionOf(chance(0, FULL_TURN), riseAt())
    const reach = chance(depth.least, depth.most)

    return { heading, reach }
  })
}

export function drawBoulder(
  { chance, useInk, shape }: LandPen,
  { across, away }: LandSpot,
  { radius, height }: RockSize,
  flora: Pick<Flora, 'rock'>,
): void {
  const { bump, grain, cutRise, picture, around, along } = BOULDER
  const start = chance(0, LARGEST_SEED)
  const cuts = cutsOf(chance, BOULDER.cuts, BOULDER.cutDepth, () =>
    chance(cutRise.least, cutRise.most),
  )

  function reachAt(heading: Vector): number {
    const [outward, rise, back] = heading
    const swell = spaceNoise(
      outward * bump.size + start,
      rise * bump.size + start,
      back * bump.size,
    )
    const roughness = spaceNoise(
      outward * grain.size + start,
      rise * grain.size,
      back * grain.size,
    )
    const reach = BOULDER.least + bump.height * swell + grain.height * roughness
    const limits = cuts.map((face) => {
      const towards = dotVector(heading, face.heading)

      return towards > BOULDER.touching ? face.reach / towards : reach
    })

    return Math.min(reach, ...limits)
  }

  function placeAt(turn: number, descent: number): Vector {
    const heading = directionOf(
      turn * FULL_TURN,
      BOULDER.top - descent * BOULDER.descent,
    )
    const reach = reachAt(heading) * radius
    const [outward, rise, back] = heading

    return [
      across + outward * reach,
      rise * reach * height,
      away + back * reach,
    ]
  }

  const repeatAcross = Math.max(2, Math.floor(radius / picture.across))
  const repeatDown = Math.max(1, (radius * height) / picture.down)

  useInk({ material: 'rock', colour: tintOf(chance, flora.rock, ROCK_CHANGE) })
  shape({ around, along, placeAt, repeat: [repeatAcross, repeatDown] })
}

function wallReach(share: number): number {
  const { stepShare, wallReach: least, wallMore } = CLIFF_FORM
  const steps = share * CLIFF.steps
  const ledge = Math.floor(steps)
  const rise = Math.min(1, (steps - ledge) * CLIFF.stepRise)
  const stepped = (ledge + rise) / CLIFF.steps

  return least + wallMore * (stepped * stepShare + share * (1 - stepShare))
}

function drawCliffPart(
  { chance, useInk, shape }: LandPen,
  { across, away }: LandSpot,
  { radius, height }: RockSize,
  flora: Pick<Flora, 'rock'>,
): void {
  const { around, along, picture, roof } = CLIFF
  const { bump, grain } = CLIFF_FORM
  const start = chance(0, LARGEST_SEED)
  const cuts = cutsOf(chance, CLIFF.cuts, CLIFF.cutDepth, () => 0)

  function reachAt([outward, , back]: Vector, descent: number): number {
    const share = Math.max(0, (descent - roof) / (1 - roof))
    const isRoof = descent < roof
    const base = isRoof ? descent * CLIFF_FORM.roofReach : wallReach(share)
    const swell = spaceNoise(
      outward * bump.size + start,
      share * bump.down,
      back * bump.size,
    )
    const roughness = spaceNoise(
      outward * grain.size + start,
      share * grain.down,
      back * grain.size,
    )
    const reach =
      base * (bump.least + bump.height * swell + grain.height * roughness)
    const cutShare = CLIFF_FORM.cutLeast + CLIFF_FORM.cutMore * share
    const limits = cuts.map((face) => {
      const towards = dotVector([outward, 0, back], face.heading)

      return towards > CLIFF_FORM.touching
        ? (face.reach * cutShare) / towards
        : reach
    })

    return Math.min(reach, ...limits)
  }

  function heightAt([outward, , back]: Vector, descent: number): number {
    const swell = spaceNoise(
      outward * 2 + start,
      descent * CLIFF.steps,
      back * 2,
    )

    if (descent < roof) {
      const { roofHeight, roofBump, roofFall } = CLIFF_FORM

      return height * (roofHeight + roofBump * swell - descent * roofFall)
    }

    const share = (descent - roof) / (1 - roof)
    const { wallHeight, wallBump } = CLIFF_FORM

    return height * (1 - share) * (wallHeight + wallBump * swell)
  }

  function placeAt(turn: number, descent: number): Vector {
    const heading = directionOf(turn * FULL_TURN)
    const reach = descent === 0 ? 0 : reachAt(heading, descent) * radius
    const upright = heightAt(heading, descent) - CLIFF.depth

    return [across + heading[0] * reach, upright, away + heading[2] * reach]
  }

  const repeatAcross = Math.max(2, Math.floor(radius / picture.across))
  const repeatDown = Math.max(1, height / picture.down)

  useInk({ material: 'rock', colour: tintOf(chance, flora.rock, ROCK_CHANGE) })
  shape({ around, along, placeAt, repeat: [repeatAcross, repeatDown] })
}

function aside(
  { across, away }: LandSpot,
  turn: number,
  length: number,
): LandSpot {
  const spotAcross = across + Math.cos(turn) * length
  const spotAway = away + Math.sin(turn) * length

  return { across: spotAcross, away: spotAway }
}

export function drawCliff(
  brush: LandPen,
  spot: LandSpot,
  size: RockSize,
  flora: Pick<Flora, 'rock'>,
): void {
  const { chance } = brush
  const { radius, height } = size

  drawCliffPart(brush, spot, size, flora)

  for (let index = 0; index < CLIFF.sides; index += 1) {
    const place = aside(spot, chance(0, FULL_TURN), radius * CLIFF_SIDE.away)
    const breadth = radius * chance(CLIFF_SIDE.least, CLIFF_SIDE.most)
    const rise = height * chance(CLIFF_SIDE.low, CLIFF_SIDE.high)

    drawCliffPart(brush, place, { radius: breadth, height: rise }, flora)
  }

  for (let index = 0; index < CLIFF.rubble; index += 1) {
    const place = aside(spot, chance(0, FULL_TURN), radius * RUBBLE.away)
    const breadth = radius * chance(RUBBLE.least, RUBBLE.most)
    const rise = chance(RUBBLE.flat, RUBBLE.tall)

    drawBoulder(brush, place, { radius: breadth, height: rise }, flora)
  }
}
