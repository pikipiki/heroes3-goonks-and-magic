import { unitVector } from '../nature/vectors.mjs'
import { drawCap } from './castle-crowns.mjs'
import { castleInk } from './castle-inks.mjs'
import { drawWindow } from './castle-towers.mjs'
import { drawBox, drawFace, shaded } from './masonry.mjs'
import type { LandPen } from '../nature/nature.types.mjs'
import type { HouseName } from './castle-shape.types.mjs'
import type { CastleHouse, CastleStyle, HousePlace } from './castle.types.mjs'

const DEPTH = -3
const HOUSES: readonly (readonly [
  across: number,
  away: number,
  turn: number,
  halfAcross: number,
  halfAway: number,
  height: number,
  roof: number,
])[] = [
  [802, 182, 0.2, 36, 24, 52, 34],
  [808, 474, -0.25, 38, 25, 54, 36],
  [706, 44, -0.2, 30, 20, 42, 28],
  [722, 604, 0.3, 32, 22, 46, 30],
  [880, 104, 1.2, 40, 26, 62, 40],
  [866, 556, 1.7, 40, 26, 60, 40],
  [990, 176, 0.1, 42, 28, 74, 46],
  [1000, 476, -0.1, 42, 28, 72, 46],
  [1080, 322, 1.5, 46, 30, 82, 48],
  [960, 66, 0.3, 34, 24, 66, 38],
  [950, 596, -0.3, 34, 24, 64, 38],
]
const HOUSE = {
  least: 0.95,
  most: 1.2,
  gable: 0.95,
  gableShade: 0.9,
  roofLeast: 0.85,
  eaves: 6,
  overhang: 5,
  roofShade: 0.8,
  windowAt: 0.45,
  windowHeight: 0.42,
  windowWidth: 4,
  windowRise: 14,
  proud: 0.8,
}
const TERRACE = { ledge: 6, rise: 20, share: 0.55 }
const ROUND_ROOF = { reach: 1.12, dome: 1.35, spire: 2.6 }
const ENDS = [-1, 1]

function drawHouseWindows(
  brush: LandPen,
  { turn, halfAcross, halfAway, height }: CastleHouse,
  placeAt: HousePlace,
): void {
  const { proud, windowAt, windowHeight, windowWidth, windowRise } = HOUSE

  for (const face of ENDS) {
    for (const side of ENDS) {
      const [across, , away] = placeAt(
        face * (halfAcross + proud),
        side * windowAt * halfAway,
        0,
      )

      drawWindow(
        brush,
        { across, away },
        {
          turn: turn + (face > 0 ? 0 : Math.PI),
          height: height * windowHeight,
          halfWidth: windowWidth,
          rise: windowRise,
        },
      )
    }
  }
}

function placer({ across, away, turn }: CastleHouse): HousePlace {
  const cosine = Math.cos(turn)
  const sine = Math.sin(turn)

  return (aside, along, upward) => [
    across + aside * cosine - along * sine,
    upward,
    away + aside * sine + along * cosine,
  ]
}

function drawGableRoof(
  brush: LandPen,
  house: CastleHouse,
  { stone, roof }: CastleStyle,
): void {
  const { turn, halfAcross, halfAway, height } = house
  const { chance } = brush
  const cosine = Math.cos(turn)
  const sine = Math.sin(turn)
  const ridge = height + house.roof
  const placeAt = placer(house)

  brush.useInk({ material: 'plain', colour: shaded(stone, HOUSE.gable) })

  for (const face of ENDS) {
    const facing = unitVector([face * cosine, 0, face * sine])
    const wall = { facing, down: 0, shade: HOUSE.gableShade }
    const peak = {
      ...wall,
      place: placeAt(face * halfAcross, 0, ridge),
      across: 1,
    }

    brush.quad([
      {
        ...wall,
        place: placeAt(face * halfAcross, -halfAway, height),
        across: 0,
      },
      {
        ...wall,
        place: placeAt(face * halfAcross, halfAway, height),
        across: 1 / 2,
      },
      peak,
      peak,
    ])
  }

  const tint = shaded(roof, chance(HOUSE.roofLeast, HOUSE.most))
  const { eaves, overhang, roofShade } = HOUSE
  const edge = height - (eaves * house.roof) / halfAway
  const reach = halfAcross + overhang

  brush.useInk({ material: 'tiles', colour: tint })

  for (const face of ENDS) {
    drawFace(
      brush,
      [
        placeAt(face * reach, face * (halfAway + eaves), edge),
        placeAt(-face * reach, face * (halfAway + eaves), edge),
        placeAt(-face * reach, 0, ridge + 1),
        placeAt(face * reach, 0, ridge + 1),
      ],
      [roofShade, 1],
    )
  }
}

function drawRoundRoof(
  brush: LandPen,
  { across, away, halfAway, height }: CastleHouse,
  style: CastleStyle,
): void {
  const { reach, dome, spire } = ROUND_ROOF
  const isDome = style.shape.house === 'dome'
  const roofName = isDome ? 'dome' : 'spire'
  const rise = isDome ? dome : spire
  const crown = { across, away, radius: halfAway * reach, height }

  drawCap(
    brush,
    { ...crown, isSquare: false },
    { slope: 1, crown: 'plain', cap: roofName, capInk: 'roof', rise },
    style,
  )
}

function drawTerrace(
  brush: LandPen,
  house: CastleHouse,
  style: CastleStyle,
): void {
  const { across, away, turn, halfAcross, halfAway, height } = house
  const { ledge, rise, share } = TERRACE

  brush.useInk(castleInk(style, 'timber'))
  drawBox(brush, {
    ...house,
    lower: height - ledge,
    upper: height,
    flare: ledge,
  })
  brush.useInk(castleInk(style, 'stone'))
  drawBox(brush, {
    across,
    away,
    turn,
    halfAcross: halfAcross * share,
    halfAway: halfAway * share,
    lower: height,
    upper: height + rise,
  })
}

function drawHipRoof(
  brush: LandPen,
  house: CastleHouse,
  style: CastleStyle,
): void {
  const { halfAcross, halfAway, height, roof } = house
  const { eaves } = HOUSE

  brush.useInk(castleInk(style, 'roof'))
  drawBox(brush, {
    ...house,
    halfAcross: halfAcross + eaves,
    halfAway: halfAway + eaves,
    lower: height - eaves,
    upper: height + roof,
    flare: -halfAway - eaves,
    isOpen: true,
  })
}

const ROOFS = {
  gable: drawGableRoof,
  hip: drawHipRoof,
  terrace: drawTerrace,
  dome: drawRoundRoof,
  spire: drawRoundRoof,
} satisfies Record<HouseName, typeof drawGableRoof>

function drawHouse(
  brush: LandPen,
  house: CastleHouse,
  style: CastleStyle,
): void {
  const { chance } = brush
  const isRound = style.shape.house === 'dome' || style.shape.house === 'spire'
  const halfAcross = isRound ? house.halfAway : house.halfAcross
  const shown = { ...house, halfAcross }
  const material = chance() > 1 / 2 ? 'bricks' : 'plain'
  const colour = shaded(style.stone, chance(HOUSE.least, HOUSE.most))

  brush.useInk({ material, colour })
  drawBox(brush, { ...shown, lower: DEPTH, upper: house.height, isOpen: true })
  ROOFS[style.shape.house](brush, shown, style)
  drawHouseWindows(brush, shown, placer(shown))
}

export function drawHouses(brush: LandPen, style: CastleStyle): void {
  for (const [
    across,
    away,
    turn,
    halfAcross,
    halfAway,
    height,
    roof,
  ] of HOUSES) {
    drawHouse(
      brush,
      { across, away, turn, halfAcross, halfAway, height, roof },
      style,
    )
  }
}
