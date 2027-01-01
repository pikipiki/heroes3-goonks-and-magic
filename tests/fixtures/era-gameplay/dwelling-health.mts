import type { BooleanHealthRow } from './dwelling-health.types.mts'

export const SOURCE_DWELLING_FLAT_HEALTH = Object.freeze([
  0, 1, 2, 4, 5, 7, 8, 10, 11, 13, 14,
])
const RANK_COUNT = SOURCE_DWELLING_FLAT_HEALTH.length - 1

function healthRow(amount: number, index: number): BooleanHealthRow {
  const values = Array.from(
    { length: RANK_COUNT },
    (entry, rank) => rank === index,
  )
  const bonus: BooleanHealthRow['bonus'] = {
    type: 'NONE',
    val: amount,
    hidden: true,
    valueType: 'ADDITIVE_VALUE',
    stacking: 'sourceDwellingFlatHealth:v1',
  }

  return { bonus, values }
}

export function sourceDwellingFlatHealthRows(
  values: readonly number[],
): [BooleanHealthRow, ...BooleanHealthRow[]] {
  if (JSON.stringify(values) !== JSON.stringify(SOURCE_DWELLING_FLAT_HEALTH)) {
    throw Error('Changed dwelling additive source health')
  }

  const [first, ...remaining] = values.slice(1).map(healthRow)
  if (first === undefined) {
    throw Error('Missing first dwelling rank')
  }

  return [first, ...remaining]
}
