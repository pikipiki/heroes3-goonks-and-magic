import { required } from '../../required-value.mjs'
import { FULL_TURN } from './seeded-chance.mjs'
import { addVector, crossVector, unitVector } from './vectors.mjs'
import type { LandPoint, LandShape, LandTube } from './nature.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'

const SIDEWAYS: Vector = [1, 0, 0]
const NO_FACING: Vector = [0, 0, 0]
const BARK_LENGTH = 40

function shapePlaces({ around, along, placeAt }: LandShape): readonly Vector[] {
  const places: Vector[] = []

  for (let ring = 0; ring <= along; ring += 1) {
    for (let step = 0; step <= around; step += 1) {
      places.push(placeAt((step % around) / around, ring / along))
    }
  }

  return places
}

function vectorAt(vectors: readonly Vector[], index: number): Vector {
  return required(vectors[index], 'point of the shape')
}

function facingOfCell(
  places: readonly Vector[],
  corner: number,
  below: number,
): Vector {
  const first = vectorAt(places, corner)
  const right = vectorAt(places, corner + 1)
  const lower = vectorAt(places, below)
  const opposite = vectorAt(places, below + 1)
  const across = addVector(right, first, -1)
  const down = addVector(lower, first, -1)
  const farAcross = addVector(opposite, lower, -1)
  const farDown = addVector(opposite, right, -1)

  return addVector(crossVector(across, down), crossVector(farAcross, farDown))
}

function shapeFacings(
  places: readonly Vector[],
  { around, along }: LandShape,
): readonly Vector[] {
  const facings = places.map(() => NO_FACING)
  const breadth = around + 1

  function collect(index: number, facing: Vector): void {
    facings[index] = addVector(vectorAt(facings, index), facing)
  }

  for (let ring = 0; ring < along; ring += 1) {
    for (let step = 0; step < around; step += 1) {
      const corner = ring * breadth + step
      const below = corner + breadth
      const facing = facingOfCell(places, corner, below)

      for (const index of [corner, corner + 1, below, below + 1]) {
        collect(index, facing)
      }
    }
  }

  for (let ring = 0; ring <= along; ring += 1) {
    const first = ring * breadth
    const seam = addVector(
      vectorAt(facings, first),
      vectorAt(facings, first + around),
    )

    facings[first] = seam
    facings[first + around] = seam
  }

  return facings.map(unitVector)
}

export function shapePoints(form: LandShape): readonly LandPoint[] {
  const { around, along, repeat } = form
  const [repeatAcross, repeatDown] = repeat
  const places = shapePlaces(form)
  const facings = shapeFacings(places, form)
  const breadth = around + 1

  return places.map((place, index) => {
    const ring = Math.floor(index / breadth)
    const facing = vectorAt(facings, index)
    const across = ((index % breadth) / around) * repeatAcross
    const down = (ring / along) * repeatDown

    return { place, facing, across, down }
  })
}

export function tubePoints({
  line,
  widths,
  sides,
  wind = 0,
}: LandTube): readonly LandPoint[] {
  const points: LandPoint[] = []
  let side = SIDEWAYS
  let length = 0

  for (const [index, place] of line.entries()) {
    const before = line[index - 1] ?? place
    const after = line[index + 1] ?? place
    const along = unitVector(addVector(after, before, -1))

    side = unitVector(crossVector(crossVector(along, side), along))
    length += Math.hypot(...addVector(place, before, -1))
    const upward = crossVector(along, side)
    const width = required(widths[index], 'width of the tube')

    for (let step = 0; step <= sides; step += 1) {
      const turn = (step * FULL_TURN) / sides
      const partway = addVector(NO_FACING, side, Math.cos(turn))
      const facing = addVector(partway, upward, Math.sin(turn))

      points.push({
        place: addVector(place, facing, width),
        facing,
        across: (step / sides) * 2,
        down: length / BARK_LENGTH,
        wind: (wind * index) / line.length,
      })
    }
  }

  return points
}
