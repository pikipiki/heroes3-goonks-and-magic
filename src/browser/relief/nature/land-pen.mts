import { LAND_MATERIALS, NUMBERS_PER_POINT } from './land-pack.mjs'
import { shapePoints, tubePoints } from './land-forms.mjs'
import { createChance } from './seeded-chance.mjs'
import type {
  LandCard,
  LandInk,
  LandPen,
  LandPoint,
  LandQuad,
  LandShape,
  LandTube,
} from './nature.types.mjs'

const FIRST_INK: LandInk = { material: 'plain', colour: [1, 1, 1] }

function pointNumbers(
  { place, facing, across, down, shade = 1, wind }: LandPoint,
  paint: LandInk,
): readonly number[] {
  const { colour, material, glow = 0, cover = 1 } = paint
  const layer = LAND_MATERIALS.indexOf(material)
  const tint = colour.map((part) => part * shade)
  const sway = wind ?? paint.wind ?? 0

  return [...place, ...facing, across, down, ...tint, sway, layer, glow, cover]
}

export function createLandPen(seed: number): LandPen {
  const numbers: number[] = []
  const triangles: number[] = []
  const chance = createChance(seed)
  let paint = FIRST_INK

  function useInk(next: LandInk): void {
    paint = next
  }

  function write(points: readonly LandPoint[]): void {
    for (const point of points) {
      numbers.push(...pointNumbers(point, paint))
    }
  }

  function join(first: number, step: number): void {
    const below = first + step

    triangles.push(first, first + 1, below + 1, first, below + 1, below)
  }

  function quad([
    upperLeft,
    upperRight,
    lowerRight,
    lowerLeft,
  ]: LandQuad): void {
    join(numbers.length / NUMBERS_PER_POINT, 2)
    write([upperLeft, upperRight, lowerLeft, lowerRight])
  }

  function card({ corners, facing, shades, winds }: LandCard): void {
    const [lowerLeft, lowerRight, upperRight, upperLeft] = corners
    const [lowerShade, upperShade] = shades
    const [lowerWind, upperWind] = winds
    const lower = { facing, shade: lowerShade, wind: lowerWind, down: 1 }
    const upper = { facing, shade: upperShade, wind: upperWind, down: 0 }

    quad([
      { ...lower, place: lowerLeft, across: 0 },
      { ...lower, place: lowerRight, across: 1 },
      { ...upper, place: upperRight, across: 1 },
      { ...upper, place: upperLeft, across: 0 },
    ])
  }

  function addRings(
    points: readonly LandPoint[],
    around: number,
    along: number,
  ): void {
    const first = numbers.length / NUMBERS_PER_POINT
    const breadth = around + 1

    write(points)

    for (let ring = 0; ring < along; ring += 1) {
      for (let step = 0; step < around; step += 1) {
        join(first + ring * breadth + step, breadth)
      }
    }
  }

  function tube(form: LandTube): void {
    addRings(tubePoints(form), form.sides, form.line.length - 1)
  }

  function shape(form: LandShape): void {
    addRings(shapePoints(form), form.around, form.along)
  }

  return { chance, useInk, quad, card, tube, shape, numbers, triangles }
}
