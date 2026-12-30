import type { CreaturePortraitArtwork } from '../components/creature/CreaturePortrait/CreaturePortrait.types.js'
import type { BattleState, BattleUnit } from './battle-state.mjs'

export type BattleInspectionUnit = Pick<
  BattleUnit,
  | 'stackId'
  | 'count'
  | 'id'
  | 'enemy'
  | 'currentHealth'
  | 'health'
  | 'maximumHealth'
> & {
  readonly key?: string | undefined
  readonly name?: string | null | undefined
}

export type BattleInspectionAvailability = Pick<
  BattleState,
  'mode' | 'manualControl' | 'autoCombat' | 'canAct' | 'canEndTactics'
>

export interface BattleInspectionState<
  Unit extends BattleInspectionUnit,
> extends BattleInspectionAvailability {
  readonly battleUnits?: readonly Unit[] | undefined
}

export type BattlePortraitSource<
  Unit extends BattleInspectionUnit = BattleUnit,
> = (unit: Unit) => string | undefined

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
