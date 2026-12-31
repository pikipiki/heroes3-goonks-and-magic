import {
  BYTES_PER_POINT,
  LAND_MATERIALS,
  POINT_PARTS,
} from '../../nature/land-pack.mjs'
import { placeOnLand } from './land-place.mjs'
import type { LandMesh } from '../../nature/nature.types.mjs'
import type { GroundAt } from './town-land.types.mjs'
import type { ReliefQuality, Vector } from '../../contracts/relief.types.mjs'

const STEPS: Readonly<Record<ReliefQuality, number>> = { high: 17, light: 30 }
const LAND = { left: -330, right: 1354, front: -60, back: 5700 }
const FLOATS_PER_POINT = 8
const FLOAT_BYTES = 4
const LARGEST_SIGNED = 127
const LARGEST_BYTE = 255
const DEPTH_SPAN = 60
const RISE_SPAN = 400
const TRIANGLE_NUMBERS = 6
const PLAIN = LAND_MATERIALS.indexOf('plain')

function shareByte(share: number): number {
  const bounded = Math.min(1, Math.max(0, share))

  return bounded * LARGEST_BYTE
}

function facingBetween(
  [leftAcross, leftUpward, leftAway]: Vector,
  [rightAcross, rightUpward, rightAway]: Vector,
  [nearAcross, nearUpward, nearAway]: Vector,
  [backAcross, backUpward, backAway]: Vector,
): Vector {
  const across: Vector = [
    rightAcross - leftAcross,
    rightUpward - leftUpward,
    rightAway - leftAway,
  ]
  const along: Vector = [
    backAcross - nearAcross,
    backUpward - nearUpward,
    backAway - nearAway,
  ]
  const facingAcross = along[1] * across[2] - along[2] * across[1]
  const facingUpward = along[2] * across[0] - along[0] * across[2]
  const facingAway = along[0] * across[1] - along[1] * across[0]
  const square = facingAcross ** 2 + facingUpward ** 2 + facingAway ** 2
  const length = Math.sqrt(square)

  return [facingAcross / length, facingUpward / length, facingAway / length]
}

function trianglesOf(columns: number, rows: number): Uint32Array {
  const cells = (columns - 1) * (rows - 1)
  const triangles = new Uint32Array(cells * TRIANGLE_NUMBERS)
  let start = 0

  for (let line = 0; line < rows - 1; line += 1) {
    for (let column = 0; column < columns - 1; column += 1) {
      const corner = line * columns + column
      const beyond = corner + columns

      triangles.set(
        [corner, corner + 1, beyond, beyond, corner + 1, beyond + 1],
        start,
      )
      start += TRIANGLE_NUMBERS
    }
  }

  return triangles
}

export function createGroundMesh(
  groundAt: GroundAt,
  quality: ReliefQuality,
): LandMesh {
  const step = STEPS[quality]
  const columns = Math.ceil((LAND.right - LAND.left) / step) + 1
  const rows = Math.ceil((LAND.back - LAND.front) / step) + 1
  const points = new ArrayBuffer(columns * rows * BYTES_PER_POINT)
  const floats = new Float32Array(points)
  const numbers = new DataView(points)
  const signed = new Int8Array(points)
  const bytes = new Uint8Array(points)

  function placeAt(column: number, line: number): Vector {
    const shownColumn = Math.min(columns - 1, Math.max(0, column))
    const shownRow = Math.min(rows - 1, Math.max(0, line))
    const start = (shownRow * columns + shownColumn) * BYTES_PER_POINT
    const across = numbers.getFloat32(start, true)
    const upward = numbers.getFloat32(start + FLOAT_BYTES, true)
    const away = numbers.getFloat32(start + 2 * FLOAT_BYTES, true)

    return [across, upward, away]
  }

  for (let index = 0; index < columns * rows; index += 1) {
    const across = LAND.left + (index % columns) * step
    const along = LAND.front + Math.floor(index / columns) * step
    const { rise, depth, pathway } = groundAt({ across, along })
    const start = index * BYTES_PER_POINT
    const wetness = shareByte(1 / 2 + depth / DEPTH_SPAN / 2)
    const height = shareByte(1 / 2 + rise / RISE_SPAN / 2)

    floats.set(placeOnLand({ across, along }, rise), index * FLOATS_PER_POINT)
    bytes.set([shareByte(pathway), wetness, height], start + POINT_PARTS.tint)
    bytes[start + POINT_PARTS.material] = PLAIN
  }

  for (let index = 0; index < columns * rows; index += 1) {
    const column = index % columns
    const line = Math.floor(index / columns)
    const facing = facingBetween(
      placeAt(column - 1, line),
      placeAt(column + 1, line),
      placeAt(column, line - 1),
      placeAt(column, line + 1),
    )

    const start = index * BYTES_PER_POINT + POINT_PARTS.facing

    signed[start] = facing[0] * LARGEST_SIGNED
    signed[start + 1] = facing[1] * LARGEST_SIGNED
    signed[start + 2] = facing[2] * LARGEST_SIGNED
  }

  const triangles = trianglesOf(columns, rows)

  return { points, triangles }
}
