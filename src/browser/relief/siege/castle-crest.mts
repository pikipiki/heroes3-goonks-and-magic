import { castleInk } from './castle-inks.mjs'
import { drawBox } from './masonry.mjs'
import type { LandPen } from '../nature/nature.types.mjs'
import type { CastleStyle, CrestSize, CrestSpot } from './castle.types.mjs'

export const CREST_SPACING = 17

const MERLON = {
  level: 1.05,
  halfAcross: 5.2,
  halfAway: 3.4,
  sunk: 1,
  rise: 14,
}
const PARAPET = { halfAcross: 3, halfAway: 8.8, sunk: 9, rise: 11 }
const POST = { halfAcross: 4, halfAway: 2, sunk: 12, rise: 16 }
const COPING = { halfAcross: 5, halfAway: 8.8, sunk: 5, rise: 6 }
const PEARL = { halfAcross: 2.4, halfAway: 2.4, sunk: 0, rise: 13 }
const CLAW = {
  outward: 9,
  rise: 27,
  sunk: 5,
  bend: 7,
  widths: [2.8, 2.1, 0.3],
  sides: 4,
}

function drawPiece(
  brush: LandPen,
  { across, away, height, turn }: CrestSpot,
  { halfAcross, halfAway, sunk, rise }: CrestSize,
): void {
  const lower = height - sunk
  const upper = height + rise

  drawBox(brush, {
    across,
    away,
    turn,
    halfAcross,
    halfAway,
    lower,
    upper,
  })
}

function drawClaw(
  brush: LandPen,
  { across, away, height, turn }: CrestSpot,
): void {
  const { outward, bend, rise, sunk, widths, sides } = CLAW
  const asideAcross = Math.cos(turn) * outward
  const asideAway = Math.sin(turn) * outward

  brush.tube({
    line: [
      [across, height - sunk, away],
      [across - asideAcross, height + bend, away - asideAway],
      [across - asideAcross, height + rise, away - asideAway],
    ],
    widths,
    sides,
  })
}

export function drawCrestPiece(
  brush: LandPen,
  spot: CrestSpot,
  style: CastleStyle,
): void {
  switch (style.shape.crest) {
    case 'merlons':
      brush.useInk(castleInk(style, 'stone', MERLON.level))
      drawPiece(brush, spot, MERLON)
      break
    case 'timber':
      brush.useInk(castleInk(style, 'timber'))
      drawPiece(brush, spot, PARAPET)
      drawPiece(brush, spot, POST)
      break
    case 'coping':
      brush.useInk(castleInk(style, 'roof'))
      drawPiece(brush, spot, COPING)
      brush.useInk(castleInk(style, 'trim'))
      drawPiece(brush, spot, PEARL)
      break
    case 'claws':
      brush.useInk(castleInk(style, 'trim'))
      drawClaw(brush, spot)
  }
}
