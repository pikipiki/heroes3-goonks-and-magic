import type { TownBuildingCostRow } from '../TownBuildingCost/TownBuildingCost.types'

export interface TownConstructionButton {
  readonly kind: 'construction'
  readonly label: string
  readonly disabled: boolean
}

export interface TownPrerequisiteButton {
  readonly kind: 'prerequisite'
  readonly label: string
  readonly buildingId: number
}

export type TownBuildingDockAction =
  TownConstructionButton | TownPrerequisiteButton

export interface TownBuildingDockProps {
  readonly backLabel: string
  readonly action: TownBuildingDockAction | undefined
  readonly cost: readonly TownBuildingCostRow[]
  readonly costLabel: string | undefined
}
