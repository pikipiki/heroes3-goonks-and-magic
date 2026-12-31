import { WALL_HEIGHT, WALL_MERLON } from './castle-walls.mjs'
import { drawTower } from './castle-towers.mjs'
import { drawBox, stoneInk } from './masonry.mjs'
import type { LandPen, LandSpot } from '../nature/nature.types.mjs'
import type { CastleStyle } from './castle.types.mjs'

const DEPTH = -3
const TOWARDS_FIELD = Math.PI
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
  spacing: 18,
  aside: 7,
  halfAcross: 5.4,
  halfAway: 3.2,
}
const BACK_TOWER = {
  radius: 27,
  height: 136,
  taller: 14,
  roof: 60,
  windows: [{ turn: TOWARDS_FIELD, height: 84, halfWidth: 3.6, rise: 17 }],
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
  const { start, ending, spacing, aside, halfAcross, halfAway } = BACK
  const { sunk, rise } = WALL_MERLON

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

  for (let along = start; along < length - ending; along += spacing) {
    drawBox(brush, {
      across: from.across + cosine * along - sine * aside,
      away: from.away + sine * along + cosine * aside,
      turn,
      halfAcross,
      halfAway,
      lower: WALL_HEIGHT - sunk,
      upper: WALL_HEIGHT + rise,
    })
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
    const { radius, windows } = BACK_TOWER
    const height = BACK_TOWER.height + (hasFlag ? BACK_TOWER.taller : 0)
    const roof = hasFlag ? BACK_TOWER.roof : 0

    drawTower(
      brush,
      { ...corner, radius, height, roof, hasFlag, windows },
      style,
    )
  }
}
