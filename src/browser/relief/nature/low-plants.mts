import { FULL_TURN } from './seeded-chance.mjs'
import { addVector, directionOf } from './vectors.mjs'
import { drawFoliage } from './foliage.mjs'
import { pickColour, tintOf } from './land-tints.mjs'
import type { Flora, LandCard, LandPen, LandSpot } from './nature.types.mjs'
import type { Colour, Vector } from '../contracts/relief.types.mjs'

const BUSH = {
  radius: 46,
  tufts: 17,
  middle: 0.1,
  spread: 0.9,
  rise: { least: 0.18, most: 0.75 },
  dome: { height: 1.15, fall: 0.7 },
  leaf: 0.42,
}
const GRASS_CHANGE = 0.2
const GRASS_BREADTH = 0.62
const GRASS_COVER = 0.6
const GRASS_LOOK: Pick<LandCard, 'shades' | 'winds'> = {
  shades: [0.62, 1.15],
  winds: [0, 0.55],
}

const UPRIGHT: Vector = [0, 1, 0]
const CACTUS = {
  body: [-5, 60, 130, 146],
  width: 12,
  peak: 0.3,
  sides: 8,
  arms: 3,
  armWidth: 7,
  turn: 2.4,
  start: { least: 40, most: 82 },
  length: { least: 28, most: 52 },
}
const CACTUS_ARM = [
  { away: 0, rise: 0, share: 0 },
  { away: 22, rise: 3, share: 0 },
  { away: 27, rise: 14, share: 0 },
  { away: 27, rise: 0, share: 1 },
  { away: 27, rise: 9, share: 1 },
]
const MUSHROOM = {
  height: 90,
  widths: [11, 8, 7],
  sides: 8,
  lean: 4,
  depth: 4,
  radius: 46,
  dome: 26,
  edge: 0.7,
  inner: 0.85,
  under: 6,
  glow: 0.22,
  around: 14,
  along: 6,
}
const MUSHROOM_STEM: Colour = [0.75, 0.68, 0.58]

export function drawBush(
  brush: LandPen,
  { across, away }: LandSpot,
  size: number,
  flora: Flora,
): void {
  const { chance, useInk } = brush
  const { rise, dome } = BUSH
  const radius = BUSH.radius * size
  const middle: Vector = [across, radius * BUSH.middle, away]
  const colour = tintOf(chance, pickColour(chance, flora.leaves))

  useInk({ material: 'leaves', colour })

  for (let index = 0; index < BUSH.tufts; index += 1) {
    const share = Math.sqrt(chance()) * BUSH.spread
    const aside = directionOf(chance(0, FULL_TURN))
    const curve = dome.height - share * dome.fall
    const height = radius * chance(rise.least, rise.most) * curve
    const foot: Vector = [across, height, away]

    drawFoliage(brush, {
      place: addVector(foot, aside, radius * share),
      middle,
      radius,
      size: radius * BUSH.leaf,
    })
  }
}

export function drawGrass(
  { chance, useInk, card }: LandPen,
  { across, away }: LandSpot,
  height: number,
  flora: Flora,
  material: 'grass' | 'reed' = 'grass',
): void {
  const colour = tintOf(chance, flora[material], GRASS_CHANGE)
  const turn = chance(0, Math.PI)
  const foot: Vector = [across, 0, away]
  const upper: Vector = [across, height, away]
  const half = height * GRASS_BREADTH

  useInk({ material, colour, cover: GRASS_COVER })

  for (const quarter of [0, Math.PI / 2]) {
    const side = directionOf(turn + quarter)

    card({
      corners: [
        addVector(foot, side, -half),
        addVector(foot, side, half),
        addVector(upper, side, half),
        addVector(upper, side, -half),
      ],
      facing: UPRIGHT,
      ...GRASS_LOOK,
    })
  }
}

export function drawCactus(
  { chance, useInk, tube }: LandPen,
  { across, away }: LandSpot,
  size: number,
  flora: Flora,
): void {
  const { sides, start, length, peak } = CACTUS

  function drawPart(line: readonly Vector[], width: number): void {
    const last = line.length - 1
    const widths = line.map((_place, index) => {
      return width * size * (index === last ? peak : 1)
    })

    tube({ line, widths, sides })
  }

  useInk({
    material: 'plain',
    colour: tintOf(chance, flora.cactus),
    cover: 0,
  })
  drawPart(
    CACTUS.body.map((rise) => [across, rise * size, away]),
    CACTUS.width,
  )

  for (let index = 0; index < CACTUS.arms; index += 1) {
    const aside = directionOf(index * CACTUS.turn + chance())
    const from = chance(start.least, start.most)
    const reach = chance(length.least, length.most)
    const line = CACTUS_ARM.map(({ away: outward, rise, share }) => {
      const height = (from + rise + reach * share) * size

      return addVector([across, height, away], aside, outward * size)
    })

    drawPart(line, CACTUS.armWidth)
  }
}

export function drawMushroom(
  { chance, useInk, tube, shape }: LandPen,
  { across, away }: LandSpot,
  size: number,
  flora: Flora,
): void {
  const { edge, inner, under, glow, around, along, sides } = MUSHROOM
  const height = MUSHROOM.height * size
  const lean = MUSHROOM.lean * size
  const radius = MUSHROOM.radius * size
  const line: readonly Vector[] = [
    [across, -MUSHROOM.depth, away],
    [across + lean, height / 2, away],
    [across, height, away],
  ]
  const widths = MUSHROOM.widths.map((width) => width * size)

  function placeAt(turn: number, descent: number): Vector {
    const isUnder = descent > edge
    const back = 1 - ((descent - edge) / (1 - edge)) * inner
    const share = isUnder ? back : descent / edge
    const angle = (share * Math.PI) / 2
    const [outward, , outAway] = directionOf(turn * FULL_TURN)
    const reach = radius * Math.sin(angle)
    const dome = MUSHROOM.dome * size * Math.cos(angle)
    const rise = height + dome - (isUnder ? under * size : 0)

    return [across + outward * reach, rise, away + outAway * reach]
  }

  useInk({
    material: 'plain',
    colour: tintOf(chance, MUSHROOM_STEM),
    cover: 0,
  })
  tube({ line, widths, sides })
  useInk({
    material: 'plain',
    colour: tintOf(chance, flora.cap),
    glow,
    cover: 0,
  })
  shape({ around, along, placeAt, repeat: [2, 1] })
}
