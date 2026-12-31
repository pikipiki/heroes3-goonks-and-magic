import { CREST_SPACING, drawCrestPiece } from './castle-crest.mjs'
import { castleInk } from './castle-inks.mjs'
import { drawTower, drawWindow } from './castle-towers.mjs'
import { drawBox, drawFace, PICTURE_LENGTH, shaded } from './masonry.mjs'
import { wallAcross } from './wall-line.mjs'
import type { LandPen, LandSpot } from '../nature/nature.types.mjs'
import type { Colour, Vector } from '../contracts/relief.types.mjs'
import type { KeepBlock, KeepGable, KeepShape } from './castle-shape.types.mjs'
import type { CastleStyle, FaceCorners } from './castle.types.mjs'

const TOWARDS_FIELD = Math.PI
const STREET = {
  away: 322,
  before: 14,
  finish: 790,
  stride: 32,
  start: 303,
  finishAway: 343,
  height: 0.5,
  level: 1.1,
  cover: 0.4,
  repeat: 0.62,
}
const LEVEL = 0.98
const CREST_INSET = 3
const WINDOW = { proud: 1.5, breadth: 0.78, halfWidth: 4.4, rise: 19 }
const GABLE = { eaves: 8, overhang: 8, below: 6, shade: 0.8, wall: 0.9 }
const TUSK = {
  bend: { outward: 26, height: 88 },
  point: { outward: 12, height: 168 },
  widths: [9, 6.5, 0.6],
  sides: 6,
  colour: [0.9, 0.85, 0.72],
} satisfies { colour: Colour } & Record<string, unknown>
const ENDS = [-1, 1]
const QUARTER = Math.PI / 2

export function drawStreet(brush: LandPen, { path }: CastleStyle): void {
  const { start, finishAway, height, stride, cover, repeat } = STREET
  const begin = wallAcross(STREET.away) + STREET.before
  const facing: Vector = [0, 1, 0]

  brush.useInk({
    material: 'cobbles',
    colour: shaded(path, STREET.level),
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

function drawBlockCrest(
  brush: LandPen,
  { across, away, halfAcross, halfAway, upper, flare = 0 }: KeepBlock,
  style: CastleStyle,
): void {
  const reachAcross = halfAcross + flare - CREST_INSET
  const reachAway = halfAway + flare - CREST_INSET
  const frontCount = Math.floor((reachAway * 2) / CREST_SPACING)
  const sideCount = Math.floor((reachAcross * 2) / CREST_SPACING)

  for (const side of ENDS) {
    const turn = side < 0 ? 0 : Math.PI

    for (let index = 0; index <= frontCount; index += 1) {
      const place = away + reachAway * ((index * 2) / frontCount - 1)
      const spot = { across: across + side * reachAcross, away: place }

      drawCrestPiece(brush, { ...spot, height: upper, turn }, style)
    }

    for (let index = 1; index < sideCount; index += 1) {
      const place = across + reachAcross * ((index * 2) / sideCount - 1)
      const spot = { across: place, away: away + side * reachAway }

      drawCrestPiece(
        brush,
        { ...spot, height: upper, turn: -side * QUARTER },
        style,
      )
    }
  }
}

function drawBlockWindows(brush: LandPen, block: KeepBlock): void {
  const { across, away, halfAcross, halfAway, lower, upper } = block
  const { flare = 0, columns = 0, openings = [] } = block
  const { proud, breadth, halfWidth, rise } = WINDOW

  for (const height of openings) {
    const share = (height - lower) / (upper - lower)
    const front = across - halfAcross - flare * share - proud

    for (let column = 0; column < columns; column += 1) {
      const place = ((column * 2 + 1) / columns - 1) * halfAway * breadth
      const spot = { across: front, away: away + place }

      drawWindow(brush, spot, {
        turn: TOWARDS_FIELD,
        height,
        halfWidth,
        rise,
      })
    }
  }
}

function drawGable(
  brush: LandPen,
  { across, away, halfAcross, halfAway, lower, rise }: KeepGable,
  style: CastleStyle,
): void {
  const { eaves, overhang, below, shade, wall } = GABLE
  const ridge = lower + rise
  const front = halfAcross + overhang
  const edge = halfAway + eaves

  brush.useInk(castleInk(style, 'roof'))

  for (const side of ENDS) {
    const corners: FaceCorners = [
      [across + side * front, lower - below, away + side * edge],
      [across - side * front, lower - below, away + side * edge],
      [across - side * front, ridge, away],
      [across + side * front, ridge, away],
    ]

    drawFace(brush, corners, [shade, 1])
  }

  const paint = style.shape.crest === 'timber' ? 'timber' : 'stone'

  brush.useInk(castleInk(style, paint, wall))

  for (const side of ENDS) {
    const face = across + side * halfAcross

    drawFace(brush, [
      [face, lower - below, away - side * halfAway],
      [face, lower - below, away + side * halfAway],
      [face, ridge - below, away],
      [face, ridge - below, away],
    ])
  }
}

function drawTusk(brush: LandPen, { across, away }: LandSpot): void {
  const { bend, point, widths, sides, colour } = TUSK

  brush.useInk({ material: 'plain', colour })
  brush.tube({
    line: [
      [across, 0, away],
      [across - bend.outward, bend.height, away],
      [across - point.outward, point.height, away],
    ],
    widths,
    sides,
  })
}

export function drawKeep(
  brush: LandPen,
  { blocks, gables = [], towers, tusks = [] }: KeepShape,
  style: CastleStyle,
): void {
  for (const block of blocks) {
    brush.useInk(castleInk(style, block.paint ?? 'stone', LEVEL))
    drawBox(brush, block)

    if (block.hasCrest) {
      drawBlockCrest(brush, block, style)
    }

    drawBlockWindows(brush, block)
  }

  for (const gable of gables) {
    drawGable(brush, gable, style)
  }

  for (const { role, ...tower } of towers) {
    drawTower(brush, { ...tower, form: style.shape.forms[role] }, style)
  }

  for (const tusk of tusks) {
    drawTusk(brush, tusk)
  }
}
