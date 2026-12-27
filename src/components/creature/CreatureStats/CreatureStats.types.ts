export interface CreatureStatDisplayRow {
  readonly key: string
  readonly name: string
  readonly short: string | null
  readonly value: string
}

export interface CreatureStatsProps {
  readonly rows: readonly CreatureStatDisplayRow[]
}
