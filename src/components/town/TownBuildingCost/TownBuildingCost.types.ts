export interface TownBuildingCostRow {
  readonly resourceKey: string
  readonly amount: string
  readonly label: string
  readonly iconUrl?: string | undefined
}

export interface TownBuildingCostProps {
  readonly rows: readonly TownBuildingCostRow[]
}
