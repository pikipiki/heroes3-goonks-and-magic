import { CREST_SPACING, drawCrestPiece } from './castle-crest.mjs'
import { WALL_HEIGHT } from './castle-walls.mjs'
import { drawTower } from './castle-towers.mjs'
import { drawBox, stoneInk } from './masonry.mjs'
import type { LandPen, LandSpot } from '../nature/nature.types.mjs'
import type { CastleStyle } from './castle.types.mjs'

const DEPTH = -3
const QUARTER = Math.PI / 2
const BACK_WALL: readonly (readonly [across: number, away: number])[] = [
  [700, -64],
  [920, -104],
  [1130, -4],
  [1190, 322],
  [1130, 648],
  [920, 751],
  [705, 711],
]
const BACK = {
  level: 0.95,
  halfWidth: 10,
  start: 10,
  ending: 6,
  aside: 7,
}
const BACK_TOWER = {
  radius: 27,
  height: 136,
  taller: 14,
}

function drawStraightWall(
  brush: LandPen,
  from: LandSpot,
  towards: LandSpot,
  style: CastleStyle,
): void {
  const breadth = towards.across - from.across
  const depth = towards.away - from.away
  const length = Math.hypot(breadth, depth)
  const turn = Math.atan2(depth, breadth)
  const cosine = Math.cos(turn)
  const sine = Math.sin(turn)
  const { start, ending, aside } = BACK

  brush.useInk(stoneInk(style, BACK.level))
  drawBox(brush, {
    across: (from.across + towards.across) / 2,
    away: (from.away + towards.away) / 2,
    turn,
    halfAcross: length / 2,
    halfAway: BACK.halfWidth,
    lower: DEPTH,
    upper: WALL_HEIGHT,
  })

  for (let along = start; along < length - ending; along += CREST_SPACING) {
    const across = from.across + cosine * along - sine * aside
    const away = from.away + sine * along + cosine * aside
    const spot = { across, away, height: WALL_HEIGHT, turn: turn - QUARTER }

    drawCrestPiece(brush, spot, style)
  }
}

export function drawBackWall(brush: LandPen, style: CastleStyle): void {
  const corners = BACK_WALL.map(([across, away]) => ({ across, away }))

  for (const [index, corner] of corners.entries()) {
    const next = corners[index + 1]

    if (next) {
      drawStraightWall(brush, corner, next, style)
    }
  }

  for (const [index, corner] of corners.entries()) {
    const hasFlag = index % 2 === 1
    const { radius } = BACK_TOWER
    const { tower, turret } = style.shape.forms
    const form = hasFlag ? turret : tower
    const height = BACK_TOWER.height + (hasFlag ? BACK_TOWER.taller : 0)

    drawTower(brush, { ...corner, radius, height, form, hasFlag }, style)
  }
}
