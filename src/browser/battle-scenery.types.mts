import type { SceneryReading } from './relief/contracts/battle.types.mjs'

export interface BattleScenery {
  readonly read: (isWide: boolean) => SceneryReading | undefined
  readonly close: () => void
  readonly giveUp: () => void
  readonly resume: () => void
}
