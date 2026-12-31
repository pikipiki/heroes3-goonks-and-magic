import { drawWall } from './castle-walls.mjs'
import { drawTower } from './castle-towers.mjs'
import {
  drawBox,
  drawFace,
  drawRubble,
  PICTURE_LENGTH,
  shaded,
  stoneInk,
} from './masonry.mjs'
import { wallPoint } from './wall-line.mjs'
import type { LandInk, LandPen } from '../nature/nature.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'
import type {
  CastlePlan,
  CastleStyle,
  FaceCorners,
  MoatBand,
} from './castle.types.mjs'

const GATE_AWAY = 322
const DOOR_AWAY = 323
const WHOLE = 2
const TURRETS = {
  places: [289, 357],
  outward: 4,
  radius: 19,
  height: 116,
  roof: 52,
  opening: { turn: Math.PI, height: 74, halfWidth: 3.4, rise: 15 },
}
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
const BRIDGE = {
  planks: 7,
  before: 22,
  stride: 9.4,
  sway: 0.02,
  halfAcross: 4.3,
  halfAway: 21,
  lower: 1,
  upper: 4.4,
  rough: 0.8,
  level: 0.85,
}
const MOAT = { start: -334, finish: 976, stride: 12 }
const BANKS: readonly MoatBand[] = [
  { near: 28, distant: 34, height: 0.4, shade: 0.42 },
  { near: 74, distant: 80, height: 0.4, shade: 0.6 },
]
const WATER: MoatBand = { near: 33, distant: 75, height: 0.8, shade: 1 }
const UPRIGHT: Vector = [0, 1, 0]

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
  const { outward, opening, places, ...form } = TURRETS

  for (const place of places) {
    const [across, , away] = wallPoint(place, outward, 0)
    const windows = [opening]

    drawTower(
      brush,
      { across, away, ...form, windows, isPlain: true, hasFlag: true },
      style,
    )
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

function drawBand(
  brush: LandPen,
  paint: LandInk,
  { near, distant, height, shade }: MoatBand,
): void {
  const facing = UPRIGHT

  brush.useInk(paint)

  for (let start = MOAT.start; start < MOAT.finish; start += MOAT.stride) {
    const finish = start + MOAT.stride
    const first = { facing, shade, down: start / PICTURE_LENGTH }
    const last = { facing, shade, down: finish / PICTURE_LENGTH }

    brush.quad([
      { ...first, place: wallPoint(start, near, height), across: 0 },
      { ...last, place: wallPoint(finish, near, height), across: 0 },
      { ...last, place: wallPoint(finish, distant, height), across: 1 },
      { ...first, place: wallPoint(start, distant, height), across: 1 },
    ])
  }
}

function drawBridge(brush: LandPen, { wood }: CastleStyle): void {
  const { chance } = brush
  const [across] = wallPoint(GATE_AWAY, 0, 0)
  const { before, stride, sway, halfAcross, halfAway, lower } = BRIDGE
  const colour = shaded(wood, BRIDGE.level)

  brush.useInk({ material: 'planks', colour, cover: 0 })

  for (let plank = 0; plank < BRIDGE.planks; plank += 1) {
    drawBox(brush, {
      across: across - before - plank * stride,
      away: DOOR_AWAY,
      turn: chance(-sway, sway),
      halfAcross,
      halfAway,
      lower,
      upper: BRIDGE.upper + chance(0, BRIDGE.rough),
    })
  }
}

export function drawMoat(brush: LandPen, style: CastleStyle): void {
  const { stone, water, isBurning = false } = style

  for (const bank of BANKS) {
    drawBand(brush, { material: 'rock', colour: stone, cover: 0 }, bank)
  }

  const glow = isBurning ? 1 : 0

  drawBand(brush, { material: 'water', colour: water, glow, cover: 0 }, WATER)
  drawBridge(brush, style)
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
