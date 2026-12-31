import type { Chance } from './nature.types.mjs'
import type { Vector } from '../contracts/relief.types.mjs'

const SEED_FACTOR = 16_807
const SEED_LIMIT = 2_147_483_647
const CELL_FACTORS: Vector = [374_761_393, 668_265_263, 1_274_126_177]
const MIXER = 1_274_126_177
const FIRST_SHIFT = 13
const SECOND_SHIFT = 16
const LARGEST_WORD = 4_294_967_295
const SMOOTH_FACTOR = 3
const CORNERS: readonly Vector[] = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [1, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [0, 1, 1],
  [1, 1, 1],
]

export const FULL_TURN = Math.PI * 2

export function createChance(start: number): Chance {
  let seed = start

  return (least = 0, most = 1) => {
    seed = (seed * SEED_FACTOR) % SEED_LIMIT

    return least + ((most - least) * seed) / SEED_LIMIT
  }
}

function cellValue(across: number, upward: number, away: number): number {
  const [first, second, third] = CELL_FACTORS
  const start = (across * first + upward * second + away * third) | 0
  const mixed = Math.imul(start ^ (start >>> FIRST_SHIFT), MIXER)

  return ((mixed ^ (mixed >>> SECOND_SHIFT)) >>> 0) / LARGEST_WORD
}

function smooth(share: number): number {
  return share * share * (SMOOTH_FACTOR - 2 * share)
}

function weightOf(part: number, share: number): number {
  return part === 1 ? share : 1 - share
}

export function spaceNoise(
  across: number,
  upward: number,
  away: number,
): number {
  const left = Math.floor(across)
  const lower = Math.floor(upward)
  const front = Math.floor(away)
  const shareAcross = smooth(across - left)
  const shareUpward = smooth(upward - lower)
  const shareAway = smooth(away - front)
  let height = 0

  for (const [right, upper, back] of CORNERS) {
    const weight =
      weightOf(right, shareAcross) *
      weightOf(upper, shareUpward) *
      weightOf(back, shareAway)

    height += weight * cellValue(left + right, lower + upper, front + back)
  }

  return height
}
