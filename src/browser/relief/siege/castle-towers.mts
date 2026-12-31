import { spaceNoise } from '../nature/seeded-chance.mjs'
import { drawCap, drawCrown } from './castle-crowns.mjs'
import {
  drawBox,
  drawDisc,
  drawRubble,
  drawTurned,
  stoneInk,
} from './masonry.mjs'
import type { LandPen, LandPoint, LandSpot } from '../nature/nature.types.mjs'
import type { Colour, Vector } from '../contracts/relief.types.mjs'
import type { CrownName } from './castle-shape.types.mjs'
import type { CastleStyle, CastleTower, CastleWindow } from './castle.types.mjs'

const SIDES = 18
const SQUARE = { sides: 4, begin: Math.PI / 4, corner: Math.SQRT2 }
const DEPTH = -3
const FOOT = { wider: 1.16, height: 18 }
const NECK_BELOW = 22
const CROWN = { wider: 1.16, below: 6, floor: 0.99, floorLevel: 0.85 }
const STONE_LEVEL = 0.96
const CAP_RAISED = {
  plain: 0,
  battlements: 8,
  timber: 21,
  claws: 2,
  gallery: 14,
} satisfies Record<CrownName, number>
const OPENING = {
  below: 50,
  stride: 58,
  lowest: 40,
  halfWidth: 3.8,
  rise: 18,
}
const TOWARDS_FIELD = Math.PI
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
const WINDOW_COLOUR: Colour = [1, 0.72, 0.34]
const FLAG_SUNK = 3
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

  useInk({ material: 'window', colour: WINDOW_COLOUR, glow: 1, cover: 0 })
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
  { across, away, radius, height, form }: CastleTower,
  style: CastleStyle,
): void {
  const { corner, begin } = SQUARE
  const sides = form.isSquare ? SQUARE.sides : SIDES
  const wide = form.isSquare ? radius * corner : radius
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
    { radius: wide * FOOT.wider, height: DEPTH },
    { radius: wide, height: FOOT.height },
    { radius: wide * RUIN.share, height: height * RUIN.height },
  ]

  drawTurned(brush, { across, away, rings, sides, begin, crestAt })
  drawRubble(
    brush,
    { across, away },
    radius * RUIN.rubbleReach,
    RUIN.rubble,
    style,
  )
}

function drawSquareShaft(
  brush: LandPen,
  { across, away, radius, height }: CastleTower,
  neck: number,
): void {
  const foot = radius * FOOT.wider
  const wide = neck * CROWN.wider
  const spot = { across, away }
  const below = height - NECK_BELOW

  drawBox(brush, {
    ...spot,
    halfAcross: foot,
    halfAway: foot,
    lower: DEPTH,
    upper: FOOT.height,
    flare: radius - foot,
  })
  drawBox(brush, {
    ...spot,
    halfAcross: radius,
    halfAway: radius,
    lower: FOOT.height,
    upper: below,
    flare: neck - radius,
  })
  drawBox(brush, {
    ...spot,
    halfAcross: neck,
    halfAway: neck,
    lower: below,
    upper: height,
    flare: wide - neck,
  })
}

function drawRoundShaft(
  brush: LandPen,
  { across, away, radius, height }: CastleTower,
  neck: number,
  style: CastleStyle,
): void {
  const wide = neck * CROWN.wider
  const rings = [
    { radius: radius * FOOT.wider, height: DEPTH },
    { radius, height: FOOT.height },
    { radius: neck, height: height - NECK_BELOW },
    { radius: wide, height: height - CROWN.below },
    { radius: wide, height },
  ]

  drawTurned(brush, { across, away, rings, sides: SIDES })
  brush.useInk(stoneInk(style, CROWN.floorLevel))
  drawDisc(
    brush,
    { across, away },
    { radius: wide * CROWN.floor, height },
    SIDES,
  )
}

function drawOpenings(
  brush: LandPen,
  { across, away, radius, height, form }: CastleTower,
): void {
  const { below, stride, lowest, halfWidth, rise } = OPENING

  for (let level = height - below; level > lowest; level -= stride) {
    const narrowing = 1 + (form.slope - 1) * (level / height)
    const spot = { across: across - radius * narrowing - 1, away }

    drawWindow(brush, spot, {
      turn: TOWARDS_FIELD,
      height: level,
      halfWidth,
      rise,
    })
  }
}

export function drawTower(
  brush: LandPen,
  tower: CastleTower,
  style: CastleStyle,
): void {
  const { across, away, radius, height, form } = tower
  const { isSquare = false, slope, crown: name } = form

  brush.useInk(stoneInk(style, STONE_LEVEL))

  if (tower.isBroken) {
    drawRuin(brush, tower, style)

    return
  }

  const neck = radius * slope

  if (isSquare) {
    drawSquareShaft(brush, tower, neck)
  } else {
    drawRoundShaft(brush, tower, neck, style)
  }

  const wide = neck * CROWN.wider
  const crown = { across, away, radius: wide, height, isSquare }
  const foot = height + CAP_RAISED[name]

  drawCrown(brush, crown, form, style)
  drawOpenings(brush, tower)

  const crest = drawCap(brush, { ...crown, height: foot }, form, style)

  if (tower.hasFlag) {
    drawFlag(brush, { across, away }, crest - FLAG_SUNK)
  }
}
