import { required } from '../../required-value.mjs'
import { FULL_TURN } from './seeded-chance.mjs'
import {
  addVector,
  crossVector,
  directionOf,
  scaled,
  unitVector,
} from './vectors.mjs'
import { tintOf } from './land-tints.mjs'
import type { Flora, LandPen, LandSpot } from './nature.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'

const TURN_SWAY = 0.3
const FIRS = {
  height: 350,
  breadth: { least: 0.23, most: 0.29 },
  trunk: [0.026, 0.015, 0.003],
  sides: 6,
  rows: 19,
  lowest: 0.1,
  taper: 0.9,
  peak: 0.025,
  fewest: 5,
  more: 4,
  droop: 0.62,
  topDroop: 0.25,
  halfBreadth: 0.5,
  edge: 5,
  lift: 0.8,
}
const FIR_LOOK = { shade: 0.55, inner: 0.6, wind: 0.05, tipWind: 0.5 }
const PALM = {
  height: 260,
  lean: { least: 0.1, most: 0.25 },
  widths: [13, 9, 8, 7.5, 7, 6.5, 6],
  sides: 7,
  wind: 0.15,
  leaves: 13,
  turn: 2.399,
  reach: { least: 0.34, most: 0.46 },
  parts: 4,
  breadth: 0.2,
  fall: -0.42,
}
const PALM_LOOK = { shade: 0.8, wind: 0.2, moreWind: 0.6 }
const FOOT_DEPTH = 6

export function drawFir(
  { chance, useInk, tube, quad }: LandPen,
  { across, away }: LandSpot,
  size: number,
  flora: Flora,
): void {
  const height = FIRS.height * size
  const breadth = height * chance(FIRS.breadth.least, FIRS.breadth.most)
  const line: readonly Vector[] = [
    [across, -FOOT_DEPTH, away],
    [across, height / 2, away],
    [across, height, away],
  ]

  useInk({ material: 'bark', colour: tintOf(chance, flora.trunk) })
  tube({ line, widths: scaled(FIRS.trunk, height), sides: FIRS.sides })
  useInk({ material: 'needles', colour: tintOf(chance, flora.needles) })

  for (let index = 0; index < FIRS.rows; index += 1) {
    const share = index / (FIRS.rows - 1)
    const rise = height * (FIRS.lowest + (1 - FIRS.lowest) * share)
    const reach = breadth * (1 - share) ** FIRS.taper + height * FIRS.peak
    const count = FIRS.fewest + Math.floor(FIRS.more * (1 - share))
    const firstTurn = chance(0, FULL_TURN)
    const heart: Vector = [across, rise, away]
    const shade = FIR_LOOK.shade + share / 2

    for (let branch = 0; branch < count; branch += 1) {
      const turn = firstTurn + (branch * FULL_TURN) / count
      const [outAcross, , outAway] = directionOf(turn)
      const length = reach * chance(1 - TURN_SWAY / 2, 1 + TURN_SWAY / 2)
      const droop = -length * (FIRS.droop + FIRS.topDroop * share)
      const peak = addVector(
        addVector(heart, [outAcross, 0, outAway], length),
        [0, droop, 0],
      )
      const side: Vector = [-outAway, 0, outAcross]
      const half = length * FIRS.halfBreadth + FIRS.edge
      const facing = unitVector([outAcross, FIRS.lift, outAway])
      const inner = { facing, shade: shade * FIR_LOOK.inner }
      const outer = { facing, shade, wind: FIR_LOOK.tipWind }
      const left = addVector(heart, side, -half)
      const right = addVector(heart, side, half)
      const farLeft = addVector(peak, side, -half)
      const farRight = addVector(peak, side, half)
      const { wind } = FIR_LOOK

      quad([
        { ...inner, wind, place: left, across: 0, down: 0 },
        { ...outer, place: farLeft, across: 1, down: 0 },
        { ...outer, place: farRight, across: 1, down: 1 },
        { ...inner, wind, place: right, across: 0, down: 1 },
      ])
    }
  }
}

function drawPalmLeaf(
  { quad }: LandPen,
  heart: Vector,
  start: Vector,
  reach: number,
): void {
  const [outAcross, , outAway] = unitVector([start[0], 0, start[2]])
  const side: Vector = [-outAway, 0, outAcross]
  const half = reach * PALM.breadth
  let place = heart
  let heading = start

  for (let part = 0; part < PALM.parts; part += 1) {
    const next = addVector(place, heading, reach / PALM.parts)
    const facing = unitVector(crossVector(side, heading))
    const from = part / PALM.parts
    const until = (part + 1) / PALM.parts
    const wind = PALM_LOOK.wind + from * PALM_LOOK.moreWind
    const nextWind = PALM_LOOK.wind + until * PALM_LOOK.moreWind
    const inner = { facing, shade: PALM_LOOK.shade, wind, across: from }
    const outer = { facing, wind: nextWind, across: until }

    quad([
      { ...inner, place: addVector(place, side, -half), down: 0 },
      { ...outer, place: addVector(next, side, -half), down: 0 },
      { ...outer, place: addVector(next, side, half), down: 1 },
      { ...inner, place: addVector(place, side, half), down: 1 },
    ])
    place = next
    heading = unitVector(addVector(heading, [0, PALM.fall, 0]))
  }
}

export function drawPalm(
  brush: LandPen,
  { across, away }: LandSpot,
  size: number,
  flora: Flora,
): void {
  const { chance, useInk, tube } = brush
  const { lean, reach, leaves, sides, wind } = PALM
  const height = PALM.height * size
  const aside = directionOf(chance(0, FULL_TURN))
  const bend = height * chance(lean.least, lean.most)
  const last = PALM.widths.length - 1
  const foot: Vector = [across, -FOOT_DEPTH, away]
  const line = PALM.widths.map((_width, index) => {
    const share = index / last
    const upright = addVector(foot, [0, height * share, 0])

    return addVector(upright, aside, bend * share * share)
  })
  const heart = required(line.at(-1), 'top of the palm')

  useInk({ material: 'bark', colour: tintOf(chance, flora.trunk) })
  tube({ line, widths: scaled(PALM.widths, size), sides, wind })
  useInk({ material: 'palm', colour: tintOf(chance, flora.palm) })

  for (let index = 0; index < leaves; index += 1) {
    const start = directionOf(index * PALM.turn, chance(0, 1))
    const length = height * chance(reach.least, reach.most)

    drawPalmLeaf(brush, heart, start, length)
  }
}
