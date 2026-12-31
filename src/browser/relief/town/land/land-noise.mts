const TABLE_SIZE = 256
const TABLE_MASK = 255
const NUMBER_BYTES = 4
const SEED_FACTOR = 16_807
const SEED_LIMIT = 2_147_483_647
const FIRST_SEED = 7919
const ROW_STEP = 57
const SMOOTH_FACTOR = 3
const OCTAVES = [
  { size: 1, share: 0.55 },
  { size: 0.47, share: 0.29 },
  { size: 0.21, share: 0.16 },
]

function createTable(): DataView {
  const table = new DataView(new ArrayBuffer(TABLE_SIZE * NUMBER_BYTES))
  let seed = FIRST_SEED

  for (let index = 0; index < TABLE_SIZE; index += 1) {
    seed = (seed * SEED_FACTOR) % SEED_LIMIT
    table.setFloat32(index * NUMBER_BYTES, seed / SEED_LIMIT)
  }

  return table
}

const TABLE = createTable()

function cellValue(across: number, along: number): number {
  const line = Math.imul(along, ROW_STEP) & TABLE_MASK
  const lineValue = TABLE.getFloat32(line * NUMBER_BYTES)
  const mixed = Math.floor(lineValue * TABLE_SIZE)
  const cell = (across + mixed) & TABLE_MASK

  return TABLE.getFloat32(cell * NUMBER_BYTES)
}

export function blend(first: number, second: number, share: number): number {
  return first + (second - first) * share
}

export function smooth(least: number, most: number, value: number): number {
  const share = Math.min(1, Math.max(0, (value - least) / (most - least)))

  return share * share * (SMOOTH_FACTOR - 2 * share)
}

export function landNoise(across: number, along: number): number {
  const left = Math.floor(across)
  const front = Math.floor(along)
  const shareAcross = smooth(0, 1, across - left)
  const near = blend(
    cellValue(left, front),
    cellValue(left + 1, front),
    shareAcross,
  )
  const back = blend(
    cellValue(left, front + 1),
    cellValue(left + 1, front + 1),
    shareAcross,
  )

  return blend(near, back, smooth(0, 1, along - front))
}

export function hills(across: number, along: number, size: number): number {
  let height = 0

  for (const { size: part, share } of OCTAVES) {
    height += landNoise(across / (size * part), along / (size * part)) * share
  }

  return height
}

export function ridges(across: number, along: number, size: number): number {
  let height = 0

  for (const { size: part, share } of OCTAVES) {
    const value = landNoise(across / (size * part), along / (size * part))

    height += (1 - Math.abs(value * 2 - 1)) ** 2 * share
  }

  return height
}
