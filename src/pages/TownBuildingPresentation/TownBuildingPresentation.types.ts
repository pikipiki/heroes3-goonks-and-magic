import type { BuildingCompletedNoticeProps } from '../../components/town/BuildingCompletedNotice/BuildingCompletedNotice.types'
import type {
  TownBuildingStatus,
  TownBuildingTabOption,
} from '../../components/town/TownBuildingTabs/TownBuildingTabs.types'
import type { TownBuildingPriceProps } from '../../components/town/TownBuildingPrice/TownBuildingPrice.types'

export interface TownBuildingSideInfo {
  readonly availability: string
  readonly dockCost: boolean
  readonly price: TownBuildingPriceProps | null
  readonly completion: BuildingCompletedNoticeProps | null
}

export interface TownBuildingCategory {
  readonly value: string
  readonly label: string
}

export interface TownBuildingListFrameProps {
  readonly statusLabel: string
  readonly selected: TownBuildingStatus
  readonly tabs: readonly TownBuildingTabOption[]
  readonly categoryLabel: string
  readonly category: string
  readonly categories: readonly TownBuildingCategory[]
  readonly grailLabel: string | null
}
