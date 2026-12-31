import { spaceNoise } from '../nature/seeded-chance.mjs'
import { addVector, crossVector, unitVector } from '../nature/vectors.mjs'
import {
  drawBox,
  drawFace,
  drawRubble,
  PICTURE_LENGTH,
  stoneInk,
} from './masonry.mjs'
import { wallPoint } from './wall-line.mjs'
import type { LandPen } from '../nature/nature.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'
import type { CastleStyle, FaceCorners, WallSpan } from './castle.types.mjs'

export const WALL_HEIGHT = 84
export const WALL_MERLON = {
  level: 1.05,
  halfAcross: 5.2,
  halfAway: 3.4,
  sunk: 1,
  rise: 14,
}

const WHOLE = 2
const STEP = 8
const DEPTH = -3
const LARGEST_SEED = 90
const HALF_WIDTH = 10
const FOOT = { outward: 15, height: 16 }
const SHADES = {
  foot: [0.55, 0.9],
  front: [0.9, 1],
  back: [0.6, 0.95],
} satisfies Record<string, readonly [number, number]>
const TOP_SHADE = { whole: 0.82, broken: 1.1 }
const DAMAGED_LEVEL = 0.88
const NOISE_SIZE = 0.11
const CRACK = { least: 30, more: 26, breadth: 0.42 }
const BREACH = {
  edge: 0.74,
  least: 0.35,
  slope: 2.3,
  rough: 0.8,
  roughMore: 0.3,
  floor: 5,
  floorMore: 17,
}
const MERLONS = { start: 8, end: 4, spacing: 17, outward: 7, tolerance: 3 }
const FALLEN = {
  damaged: [{ outward: 24, reach: 16, count: 5 }],
  broken: [
    { outward: 6, reach: 34, count: 13 },
    { outward: 30, reach: 26, count: 6 },
  ],
}

function wallTop({ start, finish, strength }: WallSpan, seed: number) {
  const middle = (start + finish) / 2
  const half = (finish - start) / 2

  return (away: number): number => {
    const share = (away - middle) / half
    const swell = spaceNoise(away * NOISE_SIZE + seed, 1, 2)

    if (strength >= WHOLE) {
      return WALL_HEIGHT
    }

    if (strength === 1) {
      const { least, more, breadth } = CRACK
      const nearness = Math.exp(-((share / breadth) ** 2))

      return WALL_HEIGHT - (least + more * swell) * nearness
    }

    const { edge, least, slope, rough, roughMore, floor, floorMore } = BREACH
    const beyond = Math.abs(share) - edge

    return beyond > 0
      ? WALL_HEIGHT * (least + slope * beyond) * (rough + roughMore * swell)
      : floor + floorMore * swell
  }
}

function depthOf([, height]: Vector): number {
  return -height / PICTURE_LENGTH
}

function drawBand(
  { quad }: LandPen,
  corners: FaceCorners,
  start: number,
  finish: number,
  [lower, upper]: readonly [number, number],
): void {
  const [lowerLeft, lowerRight, upperRight, upperLeft] = corners
  const breadth = addVector(lowerRight, lowerLeft, -1)
  const rise = addVector(upperLeft, lowerLeft, -1)
  const facing = unitVector(crossVector(breadth, rise))
  const left = { facing, across: start / PICTURE_LENGTH }
  const right = { facing, across: finish / PICTURE_LENGTH }
  quad([
    { ...left, place: lowerLeft, down: depthOf(lowerLeft), shade: lower },
    { ...right, place: lowerRight, down: depthOf(lowerRight), shade: lower },
    { ...right, place: upperRight, down: depthOf(upperRight), shade: upper },
    { ...left, place: upperLeft, down: depthOf(upperLeft), shade: upper },
  ])
}

function drawMerlons(
  brush: LandPen,
  { start, finish }: WallSpan,
  topAt: (away: number) => number,
  style: CastleStyle,
): void {
  const { level, halfAcross, halfAway, sunk, rise } = WALL_MERLON
  const { spacing, outward, tolerance } = MERLONS

  brush.useInk(stoneInk(style, level))

  for (
    let away = start + MERLONS.start;
    away < finish - MERLONS.end;
    away += spacing
  ) {
    if (topAt(away) > WALL_HEIGHT - tolerance) {
      const [across, , middle] = wallPoint(away, outward, 0)
      const [nextAcross, , nextMiddle] = wallPoint(away + 1, outward, 0)
      const turn = Math.atan2(nextAcross - across, middle - nextMiddle)

      drawBox(brush, {
        across,
        away: middle,
        turn: turn + Math.PI,
        halfAcross,
        halfAway,
        lower: WALL_HEIGHT - sunk,
        upper: WALL_HEIGHT + rise,
      })
    }
  }
}

export function drawWall(
  brush: LandPen,
  span: WallSpan,
  style: CastleStyle,
): void {
  const { start, finish, strength } = span
  const count = Math.ceil((finish - start) / STEP)
  const topAt = wallTop(span, brush.chance(0, LARGEST_SEED))
  const isBroken = strength < WHOLE
  const stone = stoneInk(style, strength === 1 ? DAMAGED_LEVEL : 1)
  const crestShade = isBroken ? TOP_SHADE.broken : TOP_SHADE.whole

  for (let index = 0; index < count; index += 1) {
    const left = start + ((finish - start) * index) / count
    const right = start + ((finish - start) * (index + 1)) / count
    const leftTop = topAt(left)
    const rightTop = topAt(right)
    const leftFoot = Math.min(FOOT.height, leftTop)
    const rightFoot = Math.min(FOOT.height, rightTop)
    const foot: FaceCorners = [
      wallPoint(left, FOOT.outward, DEPTH),
      wallPoint(right, FOOT.outward, DEPTH),
      wallPoint(right, HALF_WIDTH, rightFoot),
      wallPoint(left, HALF_WIDTH, leftFoot),
    ]
    const front: FaceCorners = [
      wallPoint(left, HALF_WIDTH, leftFoot),
      wallPoint(right, HALF_WIDTH, rightFoot),
      wallPoint(right, HALF_WIDTH, rightTop),
      wallPoint(left, HALF_WIDTH, leftTop),
    ]
    const back: FaceCorners = [
      wallPoint(right, -HALF_WIDTH, DEPTH),
      wallPoint(left, -HALF_WIDTH, DEPTH),
      wallPoint(left, -HALF_WIDTH, leftTop),
      wallPoint(right, -HALF_WIDTH, rightTop),
    ]

    brush.useInk(stone)
    drawBand(brush, foot, left, right, SHADES.foot)
    drawBand(brush, front, left, right, SHADES.front)
    drawBand(brush, back, right, left, SHADES.back)

    if (isBroken) {
      brush.useInk({ material: 'rock', colour: style.stone })
    }

    const [, , rightFront, leftFront] = front
    const [, , leftBack, rightBack] = back
    const crest: FaceCorners = [leftFront, rightFront, rightBack, leftBack]

    drawFace(brush, crest, [crestShade, crestShade])
  }

  drawMerlons(brush, span, topAt, style)

  const fallen = strength === 1 ? FALLEN.damaged : FALLEN.broken

  for (const { outward, reach, count: stones } of isBroken ? fallen : []) {
    const [across, , away] = wallPoint((start + finish) / 2, outward, 0)

    drawRubble(brush, { across, away }, reach, stones, style)
  }
}
