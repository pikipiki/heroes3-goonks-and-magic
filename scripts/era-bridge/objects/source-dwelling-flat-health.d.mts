export const SOURCE_DWELLING_FLAT_HEALTH: readonly [
  0,
  1,
  2,
  4,
  5,
  7,
  8,
  10,
  11,
  13,
  14,
]

interface HealthBonus {
  type: 'NONE'
  val: number
  hidden: true
  valueType: 'ADDITIVE_VALUE'
  stacking: string
}

export interface HealthRow {
  bonus: HealthBonus
  values: boolean[] | number[]
}

export interface RankedHealth extends HealthBonus {
  min: number
  max: number
}

interface BooleanHealthRow extends HealthRow {
  values: boolean[]
}

export function sourceDwellingFlatHealthRows(
  values: readonly number[],
): [BooleanHealthRow, ...BooleanHealthRow[]]
