import { LAND_MATERIALS, NUMBERS_PER_POINT } from './land-pack.mjs'
import { shapePoints, tubePoints } from './land-forms.mjs'
import { createChance } from './seeded-chance.mjs'
const FIRST_INK = { material: 'plain', colour: [1, 1, 1] }
function pointNumbers({ place, facing, across, down, shade = 1, wind }, paint) {
  const { colour, material, glow = 0, cover = 1 } = paint
  const layer = LAND_MATERIALS.indexOf(material)
  const tint = colour.map((part) => part * shade)
  const sway = wind ?? paint.wind ?? 0
  return [...place, ...facing, across, down, ...tint, sway, layer, glow, cover]
}
export function createLandPen(seed) {
  const numbers = []
  const triangles = []
  const chance = createChance(seed)
  let paint = FIRST_INK
  function useInk(next) {
    paint = next
  }
  function write(points) {
    for (const point of points) {
      numbers.push(...pointNumbers(point, paint))
    }
  }
  function join(first, step) {
    const below = first + step
    triangles.push(first, first + 1, below + 1, first, below + 1, below)
  }
  function quad([upperLeft, upperRight, lowerRight, lowerLeft]) {
    join(numbers.length / NUMBERS_PER_POINT, 2)
    write([upperLeft, upperRight, lowerLeft, lowerRight])
  }
  function card({ corners, facing, shades, winds }) {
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
  function addRings(points, around, along) {
    const first = numbers.length / NUMBERS_PER_POINT
    const breadth = around + 1
    write(points)
    for (let ring = 0; ring < along; ring += 1) {
      for (let step = 0; step < around; step += 1) {
        join(first + ring * breadth + step, breadth)
      }
    }
  }
  function tube(form) {
    addRings(tubePoints(form), form.sides, form.line.length - 1)
  }
  function shape(form) {
    addRings(shapePoints(form), form.around, form.along)
  }
  return { chance, useInk, quad, card, tube, shape, numbers, triangles }
}
