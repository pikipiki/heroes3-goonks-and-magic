import type { BuildingCompletedNoticeProps } from '../../components/town/BuildingCompletedNotice/BuildingCompletedNotice.types'
import type { TownBuildingPriceProps } from '../../components/town/TownBuildingPrice/TownBuildingPrice.types'

export interface TownBuildingSideInfo {
  readonly availability: string
  readonly dockCost: boolean
  readonly price: TownBuildingPriceProps | null
  readonly completion: BuildingCompletedNoticeProps | null
}
