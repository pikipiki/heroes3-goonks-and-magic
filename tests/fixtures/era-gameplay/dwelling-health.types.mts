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

export interface BooleanHealthRow extends HealthRow {
  values: boolean[]
}
