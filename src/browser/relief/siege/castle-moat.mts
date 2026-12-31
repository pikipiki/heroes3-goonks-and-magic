import { drawBox, drawTurned, PICTURE_LENGTH, shaded } from './masonry.mjs'
import { wallPoint } from './wall-line.mjs'
import type { LandInk, LandPen } from '../nature/nature.types.mjs'
import type { Colour, Vector } from '../contracts/relief.types.mjs'
import type { CastleStyle, MoatBand } from './castle.types.mjs'

const GATE_AWAY = 322
const DOOR_AWAY = 323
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
const DRY_BED: MoatBand = { near: 26, distant: 80, height: 0.5, shade: 0.5 }
const BONES = {
  count: 560,
  least: 4,
  most: 8.5,
  near: 28,
  distant: 78,
  sides: 6,
  belly: { share: 1, height: 0.7 },
  crest: { share: 0.3, height: 1.45 },
}
const BRAMBLES = {
  count: 430,
  near: 26,
  distant: 76,
  reach: 22,
  least: 10,
  most: 34,
  widths: [2.2, 1.7, 0.3],
  sides: 3,
  dull: 0.6,
}
const STAKES = {
  spacing: 15,
  near: 22,
  distant: 46,
  crest: 46,
  sway: 20,
  widths: [3.4, 2.8, 0.3],
  sides: 5,
}
const REEDS = {
  count: 170,
  near: 30,
  distant: 78,
  sway: 5,
  least: 12,
  most: 30,
  widths: [1.1, 0.8, 0.1],
  sides: 3,
}
const LITTER = { start: -170, finish: 810 }
const GATE_HALF = 30
const UPRIGHT: Vector = [0, 1, 0]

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

function isBeforeGate(away: number): boolean {
  return Math.abs(away - GATE_AWAY) < GATE_HALF
}

function drawBones(brush: LandPen, { water }: CastleStyle): void {
  const { chance } = brush
  const { count, least, most, near, distant, sides, belly, crest } = BONES

  for (let index = 0; index < count; index += 1) {
    const place = chance(LITTER.start, LITTER.finish)
    const [across, , away] = wallPoint(place, chance(near, distant), 0)
    const isClear = !isBeforeGate(place)
    const size = chance(least, most)
    const rings = [
      { radius: size / 2, height: 0 },
      { radius: size * belly.share, height: size * belly.height },
      { radius: size * crest.share, height: size * crest.height },
    ]

    if (isClear) {
      brush.useInk({
        material: 'plain',
        colour: shaded(water, chance(1 / 2, 1)),
      })
      drawTurned(brush, { across, away, rings, sides })
    }
  }
}

function drawBrambles(brush: LandPen, { water }: CastleStyle): void {
  const { chance } = brush
  const { count, near, distant, reach, least, most, ...branch } = BRAMBLES

  for (let index = 0; index < count; index += 1) {
    const place = chance(LITTER.start, LITTER.finish)

    if (!isBeforeGate(place)) {
      const outward = chance(near, distant)
      const height = chance(least, most)
      const from = wallPoint(place, outward, 0)
      const middle = wallPoint(place + chance(-reach, reach), outward, height)
      const point = wallPoint(
        place + chance(-reach, reach),
        outward + chance(-reach, reach) / 2,
        height * chance(),
      )
      const colour = shaded(water, chance(branch.dull, 2 - branch.dull))

      brush.useInk({ material: 'bark', colour })
      brush.tube({ line: [from, middle, point], ...branch })
    }
  }
}

function drawStakes(brush: LandPen, { water }: CastleStyle): void {
  const { chance } = brush
  const { spacing, near, distant, crest, sway, widths, sides } = STAKES
  const middle = (near + distant) / 2

  brush.useInk({ material: 'bark', colour: water })

  for (let place = MOAT.start; place < MOAT.finish; place += spacing) {
    if (!isBeforeGate(place)) {
      const aside = chance(-sway, sway)
      const line = [
        wallPoint(place, near, 0),
        wallPoint(place + aside / 2, middle, crest / 2),
        wallPoint(place + aside, distant, crest),
      ]

      brush.tube({ line, widths, sides })
    }
  }
}

function drawReeds(brush: LandPen, { trim }: CastleStyle): void {
  const { chance } = brush
  const { count, near, distant, sway, least, most, widths, sides } = REEDS

  for (let index = 0; index < count; index += 1) {
    const place = chance(LITTER.start, LITTER.finish)
    const bank = index % 2 === 0 ? near : distant
    const outward = bank + chance(-sway, sway)
    const height = chance(least, most)
    const from = wallPoint(place, outward, 0)
    const middle = wallPoint(place, outward, height / 2)
    const point = wallPoint(place + chance(-sway, sway), outward + sway, height)

    brush.useInk({ material: 'plain', colour: shaded(trim, chance(1 / 2, 1)) })
    brush.tube({ line: [from, middle, point], widths, sides })
  }
}

function drawWater(brush: LandPen, style: CastleStyle): void {
  const { stone, water, isBurning = false } = style

  for (const bank of BANKS) {
    drawBand(brush, { material: 'rock', colour: stone, cover: 0 }, bank)
  }

  const glow = isBurning ? 1 : 0

  drawBand(brush, { material: 'water', colour: water, glow, cover: 0 }, WATER)
}

function drawDryBed(brush: LandPen, colour: Colour): void {
  drawBand(brush, { material: 'rock', colour, cover: 0 }, DRY_BED)
}

export function drawMoat(brush: LandPen, style: CastleStyle): void {
  const { path, shape } = style

  switch (shape.moat) {
    case 'none':
      return
    case 'stakes':
      drawStakes(brush, style)

      return
    case 'water':
      drawWater(brush, style)
      break
    case 'swamp':
      drawWater(brush, style)
      drawReeds(brush, style)
      break
    case 'bones':
      drawDryBed(brush, path)
      drawBones(brush, style)
      break
    case 'brambles':
      drawDryBed(brush, path)
      drawBrambles(brush, style)
  }

  drawBridge(brush, style)
}
