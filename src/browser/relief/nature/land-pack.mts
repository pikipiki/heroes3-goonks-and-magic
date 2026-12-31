import type { LandMaterial, LandMesh, LandPen } from './nature.types.mjs'

export const LAND_MATERIALS: readonly LandMaterial[] = [
  'leaves',
  'needles',
  'palm',
  'bark',
  'rock',
  'grass',
  'reed',
  'plain',
  'bricks',
  'tiles',
  'planks',
  'window',
  'cobbles',
  'water',
]
export const NUMBERS_PER_POINT = 15
export const BYTES_PER_POINT = 32
export const POINT_PARTS = { facing: 12, picture: 16, tint: 24, material: 28 }

const FLOATS_PER_POINT = 8
const FACING = 3
const PICTURE = 6
const TINT = 8
const MATERIAL = 12
const PICTURE_FLOAT = 4
const LARGEST_BYTE = 255
const LARGEST_SIGNED = 127

function toByte(share: number): number {
  return Math.round(Math.min(1, Math.max(0, share)) * LARGEST_BYTE)
}

export function packLand({
  numbers,
  triangles,
}: Pick<LandPen, 'numbers' | 'triangles'>): LandMesh {
  const count = numbers.length / NUMBERS_PER_POINT
  const points = new ArrayBuffer(count * BYTES_PER_POINT)
  const floats = new Float32Array(points)
  const signed = new Int8Array(points)
  const bytes = new Uint8Array(points)

  for (let index = 0; index < count; index += 1) {
    const from = index * NUMBERS_PER_POINT
    const start = index * BYTES_PER_POINT
    const floatStart = index * FLOATS_PER_POINT
    const values = numbers.slice(from, from + NUMBERS_PER_POINT)
    const facing = values.slice(FACING, PICTURE)
    const tint = values.slice(TINT, MATERIAL)
    const [material = 0, ...looks] = values.slice(MATERIAL)

    floats.set(values.slice(0, FACING), floatStart)
    floats.set(values.slice(PICTURE, TINT), floatStart + PICTURE_FLOAT)
    signed.set(
      facing.map((part) => Math.round(part * LARGEST_SIGNED)),
      start + POINT_PARTS.facing,
    )
    bytes.set(tint.map(toByte), start + POINT_PARTS.tint)
    bytes.set([material, ...looks.map(toByte)], start + POINT_PARTS.material)
  }

  const order = new Uint32Array(triangles)

  return { points, triangles: order }
}
