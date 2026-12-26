import type { TownBuildingCostRow } from '../TownBuildingCost/TownBuildingCost.types'

export interface TownBuildingListCard {
  readonly buildingId: number
  readonly name: string
  readonly summary: string
  readonly artworkUrl: string | undefined
  readonly caption: string
  readonly cost: readonly TownBuildingCostRow[]
}

export interface TownBuildingListGroup {
  readonly label: string
  readonly buildings: readonly TownBuildingListCard[]
}

export interface TownBuildingListLock {
  readonly label: string
  readonly amount: number
  readonly open: boolean
}

export interface TownBuildingListProps {
  readonly turnNotice: string
  readonly emptyNotice: string
  readonly available: TownBuildingListGroup | undefined
  readonly groups: readonly TownBuildingListGroup[]
  readonly lock: TownBuildingListLock | undefined
  readonly onLockChange: (open: boolean) => void
}
