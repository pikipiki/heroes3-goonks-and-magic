export type TownBuildingStatus = 'unbuilt' | 'built'

export type TownBuildingTabOption = {
  readonly status: TownBuildingStatus
  label: string
  count: number
}

export type TownBuildingTabsProps = {
  readonly landscape: boolean
  label: string
  selected: TownBuildingStatus
  items: readonly TownBuildingTabOption[]
}
