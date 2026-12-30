import type { Improvement } from '../../src/browser/town-building-model.mts'
import type { TownFixtureState } from './town-building-menu-fixtures.types.mts'

export type ImprovementState = (
  changes?: Partial<Improvement>,
  turn?: boolean,
) => TownFixtureState

export type UpdateImprovement = (
  changes: Partial<Improvement>,
  turn?: boolean,
) => void

export interface AssetWindow {
  goonkAssetURLs?: Record<string, string>
}
