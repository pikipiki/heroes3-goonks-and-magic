import type { TownBuildingCostRow } from '../components/town/TownBuildingCost/TownBuildingCost.types.js'
import type {
  ConstructionBuilding,
  ConstructionState,
} from './town-building-model.mjs'

export interface PreparedImage {
  readonly ready: boolean
  readonly done: Promise<void>
}

export interface BuildingArtwork {
  readonly warm: (state: ConstructionState) => readonly PreparedImage[]
  readonly artURL: (
    state: ConstructionState,
    building: ConstructionBuilding,
  ) => string
  readonly pictureURL: (
    state: ConstructionState,
    building: ConstructionBuilding,
  ) => string | undefined
  readonly costRows: (
    state: ConstructionState,
    priced: PricedBuilding,
  ) => readonly TownBuildingCostRow[]
  readonly picture: (
    state: ConstructionState,
    building: ConstructionBuilding,
  ) => string
  readonly cost: (state: ConstructionState, priced: PricedBuilding) => string
}

export interface PricedBuilding {
  readonly cost?: unknown
}
