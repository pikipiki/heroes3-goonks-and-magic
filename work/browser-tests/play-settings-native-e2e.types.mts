import type {
  BattleCell,
  BattlePoint,
  BattleUnit,
} from '../../src/browser/battle-state.mjs'
import type {
  SharedBattleGame,
  SharedBattleState,
} from './shared-battle-native-e2e.types.mjs'

interface PlacedUnit extends BattleUnit {
  readonly occupied: readonly number[]
}

export interface SettingsState extends SharedBattleState {
  readonly mapSettings: {
    readonly moveTime: number
    readonly enemyMoveTime: number
  }
  readonly battleUnits?: readonly PlacedUnit[]
  readonly battleCells?: readonly BattleCell[]
  readonly focus?: BattlePoint
}

export interface SettingsGame extends SharedBattleGame {
  state(): SettingsState
  reach(
    label: string,
    accepted: (state: SettingsState) => boolean | undefined,
  ): Promise<SettingsState>
  reload(): Promise<void>
}
