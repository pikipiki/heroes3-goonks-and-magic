import { drawWall } from './castle-walls.mjs'
import { drawTower } from './castle-towers.mjs'
import { drawBox, drawFace, drawRubble, shaded, stoneInk } from './masonry.mjs'
import { wallPoint } from './wall-line.mjs'
import type { LandInk, LandPen } from '../nature/nature.types.mjs'
import type { CastlePlan, CastleStyle, FaceCorners } from './castle.types.mjs'

const GATE_AWAY = 322
const DOOR_AWAY = 323
const WHOLE = 2
const TURRETS = {
  places: [289, 357],
  outward: 4,
}
const WALL_TURRETS = { places: [190, 471], outward: 3, radius: 20, height: 112 }
const ARCH = {
  halfAcross: 13,
  halfAway: 22,
  lower: 62,
  upper: 104,
  brokenLower: 52,
  brokenUpper: 78,
}
const MERLONS = {
  places: [307, 323, 339],
  before: 9,
  halfAcross: 3.5,
  halfAway: 5,
  lower: 103,
  upper: 116,
}
const PASSAGE = { start: 302, finish: 344, depth: 11, height: 66 }
const DARK: LandInk = {
  material: 'plain',
  colour: [0.1, 0.08, 0.07],
  cover: 0,
}
const IRON: LandInk = {
  material: 'plain',
  colour: [0.22, 0.2, 0.2],
  cover: 0,
}
const DOOR = {
  before: 13,
  start: 304,
  finish: 342,
  height: 59,
  damagedStart: 34,
  damagedFinish: 50,
  damagedLevel: 0.7,
}
const BARS = {
  heights: [12, 30, 48],
  damagedLimit: 36,
  before: 14,
  halfAcross: 1.4,
  halfAway: 19,
  rise: 4,
}
const RUBBLE = { before: 14, reach: 22, count: 9 }

function upright(
  across: number,
  start: number,
  finish: number,
  heights: readonly [atStart: number, atFinish: number],
): FaceCorners {
  const [atStart, atFinish] = heights

  return [
    [across, 0, start],
    [across, 0, finish],
    [across, atFinish, finish],
    [across, atStart, start],
  ]
}

export function drawTurrets(brush: LandPen, style: CastleStyle): void {
  const { forms, gate } = style.shape
  const { places, outward, ...size } = WALL_TURRETS

  for (const place of TURRETS.places) {
    const [across, , away] = wallPoint(place, TURRETS.outward, 0)
    const spot = { across, away, form: forms.gate, hasFlag: true }

    drawTower(brush, { ...spot, ...gate }, style)
  }

  for (const place of places) {
    const [across, , away] = wallPoint(place, outward, 0)

    drawTower(brush, { across, away, ...size, form: forms.turret }, style)
  }
}

function drawArch(
  brush: LandPen,
  across: number,
  isBroken: boolean,
  style: CastleStyle,
): void {
  const { halfAcross, halfAway } = ARCH

  brush.useInk(stoneInk(style))
  drawBox(brush, {
    across,
    away: DOOR_AWAY,
    halfAcross,
    halfAway,
    lower: isBroken ? ARCH.brokenLower : ARCH.lower,
    upper: isBroken ? ARCH.brokenUpper : ARCH.upper,
  })

  if (!isBroken) {
    const { before, places, ...merlon } = MERLONS

    for (const away of places) {
      drawBox(brush, { across: across - before, away, ...merlon })
    }
  }
}

function drawPassage(brush: LandPen, across: number): void {
  const { start, finish, depth, height } = PASSAGE
  const heights = [height, height] satisfies [number, number]

  brush.useInk(DARK)
  drawFace(brush, upright(across - depth, start, finish, heights))
  drawFace(brush, upright(across + depth, finish, start, heights))
}

function drawDoor(
  brush: LandPen,
  across: number,
  isDamaged: boolean,
  { wood }: CastleStyle,
): void {
  const { before, start, finish, height, damagedLevel } = DOOR
  const heights: readonly [number, number] = isDamaged
    ? [DOOR.damagedStart, DOOR.damagedFinish]
    : [height, height]
  const colour = shaded(wood, isDamaged ? damagedLevel : 1)
  const shownBars = BARS.heights.filter(
    (height) => !isDamaged || height < BARS.damagedLimit,
  )

  brush.useInk({ material: 'planks', colour, cover: 0 })
  drawFace(brush, upright(across - before, start, finish, heights))
  brush.useInk(IRON)

  for (const lower of shownBars) {
    drawBox(brush, {
      across: across - BARS.before,
      away: DOOR_AWAY,
      halfAcross: BARS.halfAcross,
      halfAway: BARS.halfAway,
      lower,
      upper: lower + BARS.rise,
    })
  }
}

export function drawGate(
  brush: LandPen,
  { strengths, style, isGateOpen }: CastlePlan,
): void {
  const { gate } = strengths
  const [across] = wallPoint(GATE_AWAY, 0, 0)
  const isBroken = gate === 0

  drawArch(brush, across, isBroken, style)
  drawPassage(brush, across)

  if (isBroken) {
    const spot = { across: across - RUBBLE.before, away: DOOR_AWAY }

    drawRubble(brush, spot, RUBBLE.reach, RUBBLE.count, style)
  } else if (!isGateOpen) {
    drawDoor(brush, across, gate < WHOLE, style)
  }
}

export function drawCurtain(
  brush: LandPen,
  spans: readonly (readonly [start: number, finish: number])[],
  style: CastleStyle,
): void {
  for (const [start, finish] of spans) {
    drawWall(brush, { start, finish, strength: WHOLE }, style)
  }
}
