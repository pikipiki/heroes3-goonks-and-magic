import type { CreaturePortraitArtwork } from '../components/creature/CreaturePortrait/CreaturePortrait.types.js'
import type { BattleUnit } from './battle-state.mjs'

export type BattlePortraitSource = (unit: BattleUnit) => string | undefined

export interface BattleInspectionEntryView {
  readonly stackId: number
  readonly name: string
  readonly summary: string
  readonly artwork: CreaturePortraitArtwork
}

export interface BattleInspectionGroupView {
  readonly title: string
  readonly entries: readonly BattleInspectionEntryView[]
}

export interface BattleInspectionView {
  readonly helpText: string
  readonly inspectLabel: string
  readonly canInspect: boolean
  readonly groups: readonly BattleInspectionGroupView[]
}
