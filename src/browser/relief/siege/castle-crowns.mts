import { FULL_TURN } from '../nature/seeded-chance.mjs'
import { castleInk } from './castle-inks.mjs'
import { drawBox, drawTurned } from './masonry.mjs'
import type { LandPen } from '../nature/nature.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'
import type { TowerForm } from './castle-shape.types.mjs'
import type { CastleStyle, TowerCrown } from './castle.types.mjs'

const SIDES = 18
const QUARTER = FULL_TURN / 4
const SIDES_OF_SQUARE = [0, QUARTER, QUARTER * 2, -QUARTER]
const MERLON = { level: 1.05, sunk: 1, rise: 13, halfDepth: 4, away: 0.92 }
const ROUND_MERLONS = { least: 6, spacing: 24, halfWidth: 1.9 }
const SQUARE_MERLONS = { places: [-0.78, 0, 0.78], halfWidth: 0.2 }
const TIMBER = { lower: 14, rise: 15, flare: 0.16, level: 1.05, posts: 0.9 }
const POST = { half: 2.6, lower: 14, upper: 24 }
const CLAW = {
  least: 7,
  spacing: 24,
  lower: 10,
  bend: { reach: 1.24, height: 9 },
  point: { reach: 1.12, height: 32 },
  widths: [3.4, 2.7, 0.4],
  sides: 5,
}
const GALLERY = {
  lower: 12,
  reach: 1.36,
  height: 5,
  posts: 10,
  postHeight: 13,
  postWidth: 1.1,
  postSides: 4,
  neck: 0.86,
  neckRise: 14,
}
const HIP_ROOF = { overhang: 1.2, below: 3 }
const SPIRE = [
  { radius: 1.28, height: 0 },
  { radius: 0.78, height: 0.32 },
  { radius: 0.34, height: 0.74 },
  { radius: 0.03, height: 1 },
]
const DOME = [
  { radius: 0.9, height: 0 },
  { radius: 1.16, height: 0.16 },
  { radius: 1.2, height: 0.32 },
  { radius: 1, height: 0.54 },
  { radius: 0.56, height: 0.72 },
  { radius: 0.16, height: 0.86 },
  { radius: 0.02, height: 1 },
]

function drawClaw(brush: LandPen, crown: TowerCrown, turn: number): void {
  const { across, away, radius, height, isSquare } = crown
  const cosine = Math.cos(turn)
  const sine = Math.sin(turn)
  const longest = Math.max(Math.abs(cosine), Math.abs(sine))
  const reach = isSquare ? radius / longest : radius
  const { bend, point, lower, widths, sides } = CLAW

  function placeAt(share: number, rise: number): Vector {
    const distance = reach * share

    return [across + cosine * distance, height + rise, away + sine * distance]
  }

  const line = [
    placeAt(1, -lower),
    placeAt(bend.reach, bend.height),
    placeAt(point.reach, point.height),
  ]

  brush.tube({ line, widths, sides })
}

function drawClaws(
  brush: LandPen,
  crown: TowerCrown,
  style: CastleStyle,
): void {
  const around = (crown.radius * FULL_TURN) / CLAW.spacing
  const count = Math.max(CLAW.least, Math.round(around))

  brush.useInk(castleInk(style, 'trim'))

  for (let index = 0; index < count; index += 1) {
    drawClaw(brush, crown, (index / count) * FULL_TURN)
  }
}

function drawBattlements(
  brush: LandPen,
  crown: TowerCrown,
  style: CastleStyle,
): void {
  const { across, away, radius, height, isSquare } = crown
  const { least, spacing, halfWidth } = ROUND_MERLONS
  const count = Math.max(least, Math.round((radius * FULL_TURN) / spacing))
  const turns = isSquare ? SIDES_OF_SQUARE : ringTurns(count)
  const places = isSquare ? SQUARE_MERLONS.places : [0]
  const breadth = isSquare ? SQUARE_MERLONS.halfWidth : halfWidth / count
  const { halfDepth, sunk, rise } = MERLON
  const reach = radius * MERLON.away

  brush.useInk(castleInk(style, 'stone', MERLON.level))

  for (const turn of turns) {
    const cosine = Math.cos(turn)
    const sine = Math.sin(turn)

    for (const place of places) {
      const aside = place * radius

      drawBox(brush, {
        across: across + cosine * reach - sine * aside,
        away: away + sine * reach + cosine * aside,
        turn,
        halfAcross: halfDepth,
        halfAway: radius * breadth,
        lower: height - sunk,
        upper: height + rise,
      })
    }
  }
}

function ringTurns(count: number): readonly number[] {
  return Array.from(
    { length: count },
    (_turn, index) => ((index + 1 / 2) / count) * FULL_TURN,
  )
}

function drawTimber(
  brush: LandPen,
  crown: TowerCrown,
  style: CastleStyle,
): void {
  const { across, away, radius, height, isSquare } = crown
  const { rise, flare, level, posts } = TIMBER
  const lower = height - TIMBER.lower
  const upper = height + rise
  const wide = radius * (1 + flare)

  brush.useInk(castleInk(style, 'timber', level))

  if (isSquare) {
    drawBox(brush, {
      across,
      away,
      halfAcross: radius,
      halfAway: radius,
      lower,
      upper,
      flare: radius * flare,
      isOpen: true,
    })
  } else {
    const rings = [
      { radius, height: lower },
      { radius: wide, height: upper },
    ]

    drawTurned(brush, { across, away, rings, sides: SIDES })
  }

  for (const turn of ringTurns(ROUND_MERLONS.least + 2)) {
    const reach = wide * posts

    drawBox(brush, {
      across: across + Math.cos(turn) * reach,
      away: away + Math.sin(turn) * reach,
      turn,
      halfAcross: POST.half,
      halfAway: POST.half,
      lower: height - POST.lower,
      upper: height + POST.upper,
    })
  }
}

function drawGallery(
  brush: LandPen,
  crown: TowerCrown,
  style: CastleStyle,
): void {
  const { across, away, radius, height } = crown
  const reach = radius * GALLERY.reach
  const foot = height + GALLERY.height
  const neck = { radius: radius * GALLERY.neck, height: foot }
  const rings = [
    { radius, height: height - GALLERY.lower },
    { radius: reach, height },
    { radius: reach, height: foot },
    neck,
    { ...neck, height: height + GALLERY.neckRise },
  ]

  brush.useInk(castleInk(style, 'trim'))
  drawTurned(brush, { across, away, rings, sides: SIDES })

  for (const turn of ringTurns(GALLERY.posts)) {
    const left = across + Math.cos(turn) * reach
    const down = away + Math.sin(turn) * reach
    const crest = foot + GALLERY.postHeight

    brush.tube({
      line: [
        [left, foot, down],
        [left, crest, down],
      ],
      widths: [GALLERY.postWidth, 0],
      sides: GALLERY.postSides,
    })
  }
}

export function drawCrown(
  brush: LandPen,
  crown: TowerCrown,
  { crown: name }: TowerForm,
  style: CastleStyle,
): void {
  if (name === 'battlements') {
    drawBattlements(brush, crown, style)
  }

  if (name === 'timber') {
    drawTimber(brush, crown, style)
  }

  if (name === 'claws') {
    drawClaws(brush, crown, style)
  }

  if (name === 'gallery') {
    drawGallery(brush, crown, style)
  }
}

export function drawCap(
  brush: LandPen,
  { across, away, radius, height }: TowerCrown,
  { cap: name, capInk, rise }: TowerForm,
  style: CastleStyle,
): number {
  const crest = height + radius * rise

  if (name === 'none') {
    return height
  }

  brush.useInk(castleInk(style, capInk))

  if (name === 'hip') {
    const half = radius * HIP_ROOF.overhang

    drawBox(brush, {
      across,
      away,
      halfAcross: half,
      halfAway: half,
      lower: height - HIP_ROOF.below,
      upper: crest,
      flare: -half,
      isOpen: true,
    })

    return crest
  }

  const profile = name === 'dome' ? DOME : SPIRE
  const rings = profile.map((ring) => {
    const wide = ring.radius * radius
    const level = height + ring.height * radius * rise

    return { radius: wide, height: level }
  })

  drawTurned(brush, { across, away, rings, sides: SIDES })

  return crest
}
