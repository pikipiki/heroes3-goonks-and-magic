import { FULL_TURN, spaceNoise } from '../nature/seeded-chance.mjs'
import {
  drawBox,
  drawDisc,
  drawRubble,
  drawTurned,
  shaded,
  stoneInk,
} from './masonry.mjs'
import type { LandPen, LandPoint, LandSpot } from '../nature/nature.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'
import type { CastleStyle, CastleTower, CastleWindow } from './castle.types.mjs'

const SIDES = 18
const ROOF_SIDES = 16
const DEPTH = -3
const FOOT = { wider: 1.16, height: 18 }
const NECK = { share: 0.96, below: 20 }
const CROWN = { wider: 1.14, below: 6, floor: 1.13, floorLevel: 0.85 }
const STONE_LEVEL = 0.96
const BATTLEMENT = {
  level: 1.05,
  least: 6,
  spacing: 24,
  away: 1.03,
  halfDepth: 4,
  halfWidth: 1.9,
  sunk: 1,
  rise: 13,
}
const ROOF = {
  raised: 8,
  eaves: { share: 1.28, below: 3 },
  middle: { share: 0.72, rise: 0.42 },
  upper: { share: 0.3, rise: 0.78 },
  point: 0.6,
}
const RUIN = {
  share: 0.97,
  height: 0.42,
  least: 0.22,
  more: 0.34,
  size: 1.7,
  largestSeed: 50,
  rubbleReach: 1.4,
  rubble: 9,
}
const WINDOW = { colour: [1, 0.72, 0.34], reach: 0.985 } satisfies {
  colour: readonly [number, number, number]
  reach: number
}
const FLAG_ASIDE = 0.7
const POLE = { height: 46, lower: 1.6, upper: 1.2, sides: 5 }
const POLE_INK = {
  material: 'plain',
  colour: [0.35, 0.28, 0.2],
  cover: 0,
} satisfies Parameters<LandPen['useInk']>[0]
const FLAG_INK = {
  material: 'plain',
  colour: [0.86, 0.16, 0.12],
  cover: 0,
} satisfies Parameters<LandPen['useInk']>[0]
const FLAG_FACING: Vector = [-0.83, 0, 0.55]
const FLAG = {
  parts: 4,
  across: 6,
  away: 9,
  breadth: 13,
  taper: 0.16,
  drop: 1.6,
  top: 45,
  wind: 0.25,
  shade: 0.85,
}

export function drawWindow(
  { useInk, card }: LandPen,
  { across, away }: LandSpot,
  { turn, height, halfWidth, rise }: CastleWindow,
): void {
  const cosine = Math.cos(turn)
  const sine = Math.sin(turn)

  function placeAt(aside: number, upward: number): Vector {
    return [across - sine * aside, upward, away + cosine * aside]
  }

  useInk({ material: 'window', colour: WINDOW.colour, glow: 1, cover: 0 })
  card({
    corners: [
      placeAt(-halfWidth, height),
      placeAt(halfWidth, height),
      placeAt(halfWidth, height + rise),
      placeAt(-halfWidth, height + rise),
    ],
    facing: [cosine, 0, sine],
    shades: [1, 1],
    winds: [0, 0],
  })
}

export function drawFlag(
  { useInk, tube, quad }: LandPen,
  { across, away }: LandSpot,
  foot: number,
): void {
  const line: readonly Vector[] = [
    [across, foot, away],
    [across, foot + POLE.height, away],
  ]
  const crest = foot + FLAG.top

  function edgeAt(part: number, isLower: boolean): LandPoint {
    const breadth = FLAG.breadth * (1 - part * FLAG.taper) * FLAG.drop
    const place: Vector = [
      across + FLAG.across * part,
      isLower ? crest - breadth : crest,
      away + FLAG.away * part,
    ]
    const shade = isLower ? FLAG.shade : 1
    const facing = FLAG_FACING
    const down = Number(isLower)
    const wind = part * FLAG.wind
    const along = part / FLAG.parts

    return {
      place,
      facing,
      across: along,
      down,
      shade,
      wind,
    }
  }

  useInk(POLE_INK)
  tube({ line, widths: [POLE.lower, POLE.upper], sides: POLE.sides })
  useInk(FLAG_INK)

  for (let part = 0; part < FLAG.parts; part += 1) {
    quad([
      edgeAt(part, true),
      edgeAt(part + 1, true),
      edgeAt(part + 1, false),
      edgeAt(part, false),
    ])
  }
}

function drawRuin(
  brush: LandPen,
  { across, away, radius, height }: CastleTower,
  style: CastleStyle,
): void {
  const start = brush.chance(0, RUIN.largestSeed)

  function crestAt(turn: number): number {
    const swell = spaceNoise(
      Math.cos(turn) * RUIN.size + start,
      Math.sin(turn) * RUIN.size,
      1,
    )

    return height * (RUIN.least + RUIN.more * swell)
  }

  const rings = [
    { radius: radius * FOOT.wider, height: DEPTH },
    { radius, height: FOOT.height },
    { radius: radius * RUIN.share, height: height * RUIN.height },
  ]

  drawTurned(brush, { across, away, rings, sides: SIDES, crestAt })
  drawRubble(
    brush,
    { across, away },
    radius * RUIN.rubbleReach,
    RUIN.rubble,
    style,
  )
}

function drawBattlements(
  brush: LandPen,
  { across, away, radius, height }: CastleTower,
  style: CastleStyle,
): void {
  const { least, spacing, halfDepth, halfWidth, sunk, rise } = BATTLEMENT
  const count = Math.max(least, Math.round((radius * FULL_TURN) / spacing))
  const reach = radius * BATTLEMENT.away

  brush.useInk(stoneInk(style, BATTLEMENT.level))

  for (let index = 0; index < count; index += 1) {
    const turn = ((index + 1 / 2) / count) * FULL_TURN

    drawBox(brush, {
      across: across + Math.cos(turn) * reach,
      away: away + Math.sin(turn) * reach,
      turn,
      halfAcross: halfDepth,
      halfAway: (radius * halfWidth) / count,
      lower: height - sunk,
      upper: height + rise,
    })
  }
}

function drawRoof(
  brush: LandPen,
  { across, away, radius }: CastleTower,
  foot: number,
  rise: number,
  { roof }: CastleStyle,
): void {
  const { eaves, middle, upper, point } = ROOF
  const rings = [
    { radius: radius * eaves.share, height: foot - eaves.below },
    { radius: radius * middle.share, height: foot + rise * middle.rise },
    { radius: radius * upper.share, height: foot + rise * upper.rise },
    { radius: point, height: foot + rise },
  ]

  brush.useInk({ material: 'tiles', colour: shaded(roof, 1) })
  drawTurned(brush, { across, away, rings, sides: ROOF_SIDES })
}

export function drawTower(
  brush: LandPen,
  tower: CastleTower,
  style: CastleStyle,
): void {
  const { across, away, radius, height, roof = 0, isPlain = false } = tower

  brush.useInk(stoneInk(style, STONE_LEVEL))

  if (tower.isBroken) {
    drawRuin(brush, tower, style)

    return
  }

  const rings = [
    { radius: radius * FOOT.wider, height: DEPTH },
    { radius, height: FOOT.height },
    { radius: radius * NECK.share, height: height - NECK.below },
    { radius: radius * CROWN.wider, height: height - CROWN.below },
    { radius: radius * CROWN.wider, height },
  ]

  drawTurned(brush, { across, away, rings, sides: SIDES })
  brush.useInk(stoneInk(style, CROWN.floorLevel))
  drawDisc(brush, tower, { radius: radius * CROWN.floor, height }, SIDES)

  if (!isPlain) {
    drawBattlements(brush, tower, style)
  }

  for (const opening of tower.windows) {
    const reach = radius * WINDOW.reach + 1
    const spot = {
      across: across + Math.cos(opening.turn) * reach,
      away: away + Math.sin(opening.turn) * reach,
    }

    drawWindow(brush, spot, opening)
  }

  const foot = height + (isPlain ? 0 : ROOF.raised)
  const rise = roof * style.spire

  if (roof) {
    drawRoof(brush, tower, foot, rise, style)
  }

  if (tower.hasFlag) {
    const aside = roof ? 0 : radius * FLAG_ASIDE
    const pole = roof ? foot + rise - ROOF.eaves.below : height

    drawFlag(brush, { across: across + aside, away }, pole)
  }
}
