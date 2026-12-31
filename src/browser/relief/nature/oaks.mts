import { FULL_TURN } from './seeded-chance.mjs'
import { addVector, directionOf, scaled, unitVector } from './vectors.mjs'
import { drawFoliage } from './foliage.mjs'
import { pickColour, tintOf } from './land-tints.mjs'
import type {
  Flora,
  LandCard,
  LandPen,
  LandSpot,
  OakForm,
} from './nature.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'

const OAKS = {
  height: 300,
  lean: 0.05,
  branches: 6,
  bareBranches: 7,
  fork: 0.35,
  trunk: [0.062, 0.038, 0.03, 0.01],
  branch: [0.022, 0.014, 0.004],
  twig: [0.007, 0.002],
  sides: 7,
  branchSides: 5,
  twigSides: 4,
  rise: { least: 0.52, most: 0.8 },
  reach: { least: 0.17, most: 0.3 },
  bend: { least: 0.42, most: 0.52 },
  crown: { height: 0.6, radius: 0.36, spread: 0.15, leaf: 0.078 },
  tufts: 17,
  weepingTufts: 10,
  twigs: 4,
}
const OAK_TRUNK = [
  { height: -0.02, lean: 0 },
  { height: 0.12, lean: 0.3 },
  { height: OAKS.fork, lean: 1 },
  { height: 0.6, lean: 1.5 },
]
const OAK_TOP = { height: 0.74, lean: 1.5 }
const TURN_SWAY = 0.3
const HALF_REACH = 0.55
const TWIG = { turn: 1.4, rise: 1, least: 0.08, most: 0.19 }
const TUFT_RISE = { least: -0.7, most: 1.4 }
const WEEPING = {
  strands: 5,
  least: 0.2,
  most: 0.34,
  breadth: 0.06,
  away: 0.16,
}
const WEEPING_LOOK: Pick<LandCard, 'shades' | 'winds'> = {
  shades: [0.9, 0.7],
  winds: [0.2, 1],
}

function drawTwigs(
  brush: LandPen,
  base: Vector,
  turn: number,
  height: number,
): void {
  const { chance, tube } = brush

  for (let index = 0; index < OAKS.twigs; index += 1) {
    const aside = directionOf(
      turn + chance(-TWIG.turn, TWIG.turn),
      chance(0, TWIG.rise),
    )
    const length = height * chance(TWIG.least, TWIG.most)
    const peak = addVector(base, aside, length)
    const widths = scaled(OAKS.twig, height)

    tube({ line: [base, peak], widths, sides: OAKS.twigSides })
  }
}

function drawWeeping(
  brush: LandPen,
  peak: Vector,
  middle: Vector,
  size: number,
): void {
  const { chance, card } = brush

  for (let index = 0; index < WEEPING.strands; index += 1) {
    const aside = directionOf(chance(0, FULL_TURN))
    const start = addVector(peak, aside, size * chance(0, WEEPING.away))
    const length = size * chance(WEEPING.least, WEEPING.most)
    const lower = addVector(start, [0, -length, 0])
    const side = directionOf(chance(0, Math.PI))
    const breadth = size * WEEPING.breadth
    const facing = unitVector(addVector(start, middle, -1))

    card({
      corners: [
        addVector(start, side, -breadth),
        addVector(start, side, breadth),
        addVector(lower, side, breadth),
        addVector(lower, side, -breadth),
      ],
      facing,
      ...WEEPING_LOOK,
    })
  }
}

export function drawOak(
  brush: LandPen,
  { across, away }: LandSpot,
  size: number,
  flora: Flora,
  { isBare = false, isWeeping = false }: OakForm = {},
): void {
  const { chance, useInk, tube } = brush
  const height = OAKS.height * size
  const lean = [chance(-OAKS.lean, OAKS.lean), chance(-OAKS.lean, OAKS.lean)]
  const [leanAcross = 0, leanAway = 0] = lean

  function placeAt(part: { height: number; lean: number }): Vector {
    const placeAcross = across + leanAcross * part.lean * height
    const placeAway = away + leanAway * part.lean * height

    return [placeAcross, part.height * height, placeAway]
  }

  useInk({ material: 'bark', colour: tintOf(chance, flora.trunk) })
  tube({
    line: OAK_TRUNK.map(placeAt),
    widths: scaled(OAKS.trunk, height),
    sides: OAKS.sides,
  })

  const fork = placeAt({ height: OAKS.fork, lean: 1 })
  const tips = [placeAt(OAK_TOP)]
  const branches = isBare ? OAKS.bareBranches : OAKS.branches
  const firstTurn = chance(0, FULL_TURN)

  for (let index = 0; index < branches; index += 1) {
    const sway = chance(-TURN_SWAY, TURN_SWAY)
    const turn = firstTurn + (index * FULL_TURN) / branches + sway
    const reach = height * chance(OAKS.reach.least, OAKS.reach.most)
    const rise = chance(OAKS.rise.least, OAKS.rise.most)
    const bend = chance(OAKS.bend.least, OAKS.bend.most)
    const aside = directionOf(turn)
    const peak = addVector(placeAt({ height: rise, lean: 1 }), aside, reach)
    const elbow = placeAt({ height: bend, lean: 1 })
    const middle = addVector(elbow, aside, reach * HALF_REACH)

    tube({
      line: [fork, middle, peak],
      widths: scaled(OAKS.branch, height),
      sides: OAKS.branchSides,
    })
    tips.push(peak)

    if (isBare) {
      drawTwigs(brush, peak, turn, height)
      drawTwigs(brush, middle, turn, height)
    }
  }

  if (isBare) {
    return
  }

  const { crown } = OAKS
  const middle = placeAt({ height: crown.height, lean: 1 })
  const tufts = isWeeping ? OAKS.weepingTufts : OAKS.tufts
  const colour = tintOf(chance, pickColour(chance, flora.leaves))

  useInk({ material: 'leaves', colour })

  for (const peak of tips) {
    for (let index = 0; index < tufts; index += 1) {
      const rise = chance(TUFT_RISE.least, TUFT_RISE.most)
      const aside = directionOf(chance(0, FULL_TURN), rise)
      const spread = height * crown.spread * Math.cbrt(chance())
      const radius = height * crown.radius

      drawFoliage(brush, {
        place: addVector(peak, aside, spread),
        middle,
        radius,
        size: height * crown.leaf,
      })
    }
  }

  if (isWeeping) {
    useInk({ material: 'reed', colour })

    for (const peak of tips) {
      drawWeeping(brush, peak, middle, height)
    }
  }
}
