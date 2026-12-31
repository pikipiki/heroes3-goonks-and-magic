import { drawTower, drawWindow } from './castle-towers.mjs'
import { drawBox, PICTURE_LENGTH, shaded, stoneInk } from './masonry.mjs'
import { wallAcross } from './wall-line.mjs'
import type { LandPen } from '../nature/nature.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'
import type { CastleStyle, CastleTower } from './castle.types.mjs'

const DEPTH = -3
const TOWARDS_FIELD = Math.PI
const STREET = {
  away: 322,
  before: 14,
  finish: 790,
  stride: 32,
  start: 303,
  finishAway: 343,
  height: 0.5,
  level: 0.8,
  cover: 0.4,
  repeat: 0.62,
}
const KEEP = {
  across: 890,
  away: 322,
  halfAcross: 56,
  halfAway: 74,
  height: 150,
  ledge: 158,
  flare: 4,
  level: 0.98,
}
const KEEP_FRONT = { count: 11, start: 70, stride: 14, outward: 57 }
const KEEP_SIDE = { count: 8, start: 52, stride: 15, outward: 75 }
const KEEP_MERLON = { thin: 3, wide: 4, lower: 157, upper: 169 }
const KEEP_WINDOWS = {
  outward: 57.5,
  start: 52,
  stride: 26,
  columns: 5,
  heights: [48, 100],
  halfWidth: 5,
  rise: 22,
}
const KEEP_TOWER = { radius: 19, isPlain: true }
const KEEP_OPENING = {
  turn: TOWARDS_FIELD,
  below: 48,
  halfWidth: 3.4,
  rise: 16,
}
const KEEP_TOWERS = [
  { across: 834, away: 248, height: 196, roof: 66 },
  { across: 834, away: 396, height: 188, roof: 66 },
  { across: 946, away: 248, height: 212, roof: 70 },
  { across: 946, away: 396, height: 206, roof: 70 },
]
const HIGH_TOWER: CastleTower = {
  across: 916,
  away: 330,
  radius: 27,
  height: 292,
  roof: 96,
  isPlain: true,
  hasFlag: true,
  windows: [
    { turn: TOWARDS_FIELD, height: 240, halfWidth: 4.4, rise: 22 },
    { turn: TOWARDS_FIELD, height: 196, halfWidth: 4.4, rise: 22 },
  ],
}
const ENDS = [-1, 1]

export function drawStreet(brush: LandPen, { stone }: CastleStyle): void {
  const { start, finishAway, height, stride, cover, repeat } = STREET
  const begin = wallAcross(STREET.away) + STREET.before
  const facing: Vector = [0, 1, 0]

  brush.useInk({
    material: 'cobbles',
    colour: shaded(stone, STREET.level),
    cover,
  })

  for (let left = begin; left < STREET.finish; left += stride) {
    const right = left + stride
    const from = { facing, across: left / PICTURE_LENGTH }
    const towards = { facing, across: right / PICTURE_LENGTH }

    brush.quad([
      { ...from, place: [left, height, start], down: 0 },
      { ...towards, place: [right, height, start], down: 0 },
      { ...towards, place: [right, height, finishAway], down: repeat },
      { ...from, place: [left, height, finishAway], down: repeat },
    ])
  }
}

function drawKeepMerlons(brush: LandPen): void {
  const { thin, wide, lower, upper } = KEEP_MERLON

  for (const side of ENDS) {
    for (let index = 0; index < KEEP_FRONT.count; index += 1) {
      drawBox(brush, {
        across: KEEP.across + side * KEEP_FRONT.outward,
        away: KEEP.away - KEEP_FRONT.start + index * KEEP_FRONT.stride,
        halfAcross: thin,
        halfAway: wide,
        lower,
        upper,
      })
    }

    for (let index = 0; index < KEEP_SIDE.count; index += 1) {
      drawBox(brush, {
        across: KEEP.across - KEEP_SIDE.start + index * KEEP_SIDE.stride,
        away: KEEP.away + side * KEEP_SIDE.outward,
        halfAcross: wide,
        halfAway: thin,
        lower,
        upper,
      })
    }
  }
}

export function drawKeep(brush: LandPen, style: CastleStyle): void {
  const { across, away, halfAcross, halfAway, height, ledge, flare } = KEEP
  const base = { across, away, halfAcross, halfAway }

  brush.useInk(stoneInk(style, KEEP.level))
  drawBox(brush, { ...base, lower: DEPTH, upper: height })
  drawBox(brush, { ...base, lower: height, upper: ledge, flare })
  drawKeepMerlons(brush)

  const { start, stride, columns, heights, ...opening } = KEEP_WINDOWS
  const front = across - KEEP_WINDOWS.outward

  for (let column = 0; column < columns; column += 1) {
    const spot = { across: front, away: away - start + column * stride }

    for (const foot of heights) {
      drawWindow(brush, spot, {
        turn: TOWARDS_FIELD,
        height: foot,
        halfWidth: opening.halfWidth,
        rise: opening.rise,
      })
    }
  }

  for (const place of KEEP_TOWERS) {
    const { below, ...shape } = KEEP_OPENING
    const windows = [{ ...shape, height: place.height - below }]

    drawTower(brush, { ...place, ...KEEP_TOWER, windows }, style)
  }

  drawTower(brush, HIGH_TOWER, style)
}
