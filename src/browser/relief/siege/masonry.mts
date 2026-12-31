import { drawBoulder } from '../nature/rocks.mjs'
import { FULL_TURN } from '../nature/seeded-chance.mjs'
import { addVector, crossVector, unitVector } from '../nature/vectors.mjs'
import { required } from '../../required-value.mjs'
import type { LandInk, LandPen, LandPoint } from '../nature/nature.types.mjs'
import type { Colour, Vector } from '../contracts/relief.types.mjs'
import type { LandSpot } from '../nature/nature.types.mjs'
import type {
  CastleBox,
  CastleStyle,
  FaceCorners,
  TurnedForm,
  TurnedRing,
} from './castle.types.mjs'

export const PICTURE_LENGTH = 64

const FLAT = 0.8
const BURIED = 4
const FOOT_SHADE = { box: 0.62, turned: 0.6 }
const WALL_SHADE = 0.9
const DISC_SHADE = 0.8
const RUBBLE = { least: 4, most: 12, flat: 0.6, tall: 0.9 }
const SIDES: readonly (readonly [number, number])[] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
]
const TOP_ORDER = { first: 0, second: 3, third: 2, fourth: 1 }

export function shaded(colour: Colour, level: number): Colour {
  const [redPart, greenPart, bluePart] = colour
  const shownRed = Math.min(1, redPart * level)
  const shownGreen = Math.min(1, greenPart * level)
  const shownBlue = Math.min(1, bluePart * level)

  return [shownRed, shownGreen, shownBlue]
}

export function stoneInk(
  { stone, isWooden = false }: CastleStyle,
  level = 1,
): LandInk {
  const colour = shaded(stone, level)
  const material = isWooden ? 'planks' : 'bricks'

  return { material, colour }
}

function pictureDepth(place: Vector, foot: Vector, isFlat: boolean): number {
  const length = isFlat ? Math.hypot(...addVector(place, foot, -1)) : 0

  return -(place[1] + length) / PICTURE_LENGTH
}

export function drawFace(
  { quad }: LandPen,
  [lowerLeft, lowerRight, upperRight, upperLeft]: FaceCorners,
  [lower, upper]: readonly [number, number] = [1, 1],
): void {
  const breadth = addVector(lowerRight, lowerLeft, -1)
  const rise = addVector(upperLeft, lowerLeft, -1)
  const facing = unitVector(crossVector(rise, breadth))
  const isFlat = Math.abs(facing[1]) >= FLAT
  const isSideways = Math.abs(facing[0]) > Math.abs(facing[2])
  const begin = isSideways ? lowerLeft[2] : lowerLeft[0]
  const start = isFlat ? 0 : begin / PICTURE_LENGTH
  const finish = start + Math.hypot(...breadth) / PICTURE_LENGTH

  const depths = [
    pictureDepth(lowerLeft, lowerLeft, isFlat),
    pictureDepth(lowerRight, lowerRight, isFlat),
    pictureDepth(upperRight, lowerRight, isFlat),
    pictureDepth(upperLeft, lowerLeft, isFlat),
  ]
  const [first = 0, second = 0, third = 0, fourth = 0] = depths
  const below = { facing, shade: lower }
  const above = { facing, shade: upper }

  quad([
    { ...below, place: lowerLeft, across: start, down: first },
    { ...below, place: lowerRight, across: finish, down: second },
    { ...above, place: upperRight, across: finish, down: third },
    { ...above, place: upperLeft, across: start, down: fourth },
  ])
}

export function drawBox(brush: LandPen, shape: CastleBox): void {
  const { across, away, turn = 0, lower, upper, flare = 0 } = shape
  const cosine = Math.cos(turn)
  const sine = Math.sin(turn)

  function cornerAt(index: number, height: number, wider: number): Vector {
    const [side, ending] = required(
      SIDES[index % SIDES.length],
      'side of the box',
    )
    const outward = side * (shape.halfAcross + wider)
    const along = ending * (shape.halfAway + wider)

    return [
      across + outward * cosine - along * sine,
      height,
      away + outward * sine + along * cosine,
    ]
  }

  const foot = lower < BURIED ? FOOT_SHADE.box : WALL_SHADE

  for (const index of SIDES.keys()) {
    const corners: FaceCorners = [
      cornerAt(index + 1, lower, 0),
      cornerAt(index, lower, 0),
      cornerAt(index, upper, flare),
      cornerAt(index + 1, upper, flare),
    ]

    drawFace(brush, corners, [foot, 1])
  }

  if (!shape.isOpen) {
    const { first, second, third, fourth } = TOP_ORDER

    drawFace(brush, [
      cornerAt(first, upper, flare),
      cornerAt(second, upper, flare),
      cornerAt(third, upper, flare),
      cornerAt(fourth, upper, flare),
    ])
  }
}

function ringPoint(
  { across, away }: LandSpot,
  { radius, height }: TurnedRing,
  turn: number,
  slope: number,
  widest: number,
): LandPoint {
  const cosine = Math.cos(turn)
  const sine = Math.sin(turn)
  const place: Vector = [across + cosine * radius, height, away + sine * radius]
  const facing = unitVector([cosine, slope, sine])
  const around = (turn * widest) / PICTURE_LENGTH
  const down = -height / PICTURE_LENGTH
  const shade = height < BURIED ? FOOT_SHADE.turned : 1

  return { place, facing, across: around, down, shade }
}

function drawRing(
  brush: LandPen,
  form: TurnedForm,
  lower: TurnedRing,
  upper: TurnedRing,
  heightAt: (turn: number) => number,
): void {
  const { sides } = form
  const { radius: widest } = required(form.rings[0], 'foot of the tower')
  const rise = Math.max(1, Math.abs(upper.height - lower.height))
  const slope = (lower.radius - upper.radius) / rise

  for (let side = 0; side < sides; side += 1) {
    const turn = (side / sides) * FULL_TURN
    const next = ((side + 1) / sides) * FULL_TURN
    const peak = { radius: upper.radius, height: heightAt(turn) }
    const nextPeak = { radius: upper.radius, height: heightAt(next) }

    brush.quad([
      ringPoint(form, lower, turn, slope, widest),
      ringPoint(form, lower, next, slope, widest),
      { ...ringPoint(form, nextPeak, next, slope, widest), shade: 1 },
      { ...ringPoint(form, peak, turn, slope, widest), shade: 1 },
    ])
  }
}

export function drawTurned(brush: LandPen, form: TurnedForm): void {
  const { rings, crestAt } = form

  for (const [index, upper] of rings.slice(1).entries()) {
    const lower = required(rings[index], 'ring of the tower')
    const isCrest = index + 2 === rings.length
    const heightAt = isCrest ? crestAt : undefined

    drawRing(brush, form, lower, upper, heightAt ?? (() => upper.height))
  }
}

export function drawDisc(
  brush: LandPen,
  spot: LandSpot,
  { radius, height }: TurnedRing,
  sides: number,
): void {
  const facing: Vector = [0, 1, 0]

  function pointAt(turn: number, reach: number): LandPoint {
    const aside = Math.cos(turn) * reach
    const beyond = Math.sin(turn) * reach
    const place: Vector = [spot.across + aside, height, spot.away + beyond]
    const across = 1 / 2 + aside / PICTURE_LENGTH
    const down = 1 / 2 + beyond / PICTURE_LENGTH

    return { place, facing, across, down, shade: DISC_SHADE }
  }

  const middle = pointAt(0, 0)

  for (let side = 0; side < sides; side += 1) {
    const edge = pointAt((side / sides) * FULL_TURN, radius)
    const next = pointAt(((side + 1) / sides) * FULL_TURN, radius)

    brush.quad([middle, edge, next, next])
  }
}

export function drawRubble(
  brush: LandPen,
  { across, away }: LandSpot,
  reach: number,
  count: number,
  { stone }: CastleStyle,
): void {
  const { chance } = brush

  for (let index = 0; index < count; index += 1) {
    const turn = chance(0, FULL_TURN)
    const distance = reach * Math.sqrt(chance())
    const spot = {
      across: across + Math.cos(turn) * distance,
      away: away + Math.sin(turn) * distance,
    }
    const radius = chance(RUBBLE.least, RUBBLE.most)
    const height = chance(RUBBLE.flat, RUBBLE.tall)

    drawBoulder(brush, spot, { radius, height }, { rock: stone })
  }
}
