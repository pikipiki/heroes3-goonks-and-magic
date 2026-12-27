import type { TownBuildingCostRow } from '../TownBuildingCost/TownBuildingCost.types'

interface TownBuildingPriceBaseProps {
  label: string
  rows: readonly TownBuildingCostRow[]
}

export interface TownBuildingConstructionProps extends TownBuildingPriceBaseProps {
  kind: 'construction'
}

export interface TownBuildingImprovementProps extends TownBuildingPriceBaseProps {
  kind: 'improvement'
  resultLabel: string
  actionLabel: string
  disabled: boolean
}

export type TownBuildingPriceProps =
  TownBuildingConstructionProps | TownBuildingImprovementProps
