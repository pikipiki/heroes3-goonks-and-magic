import type { BattleState } from './battle-state.mjs'

export type DirectorState = Omit<BattleState, 'activeStack'> & {
  readonly activeStack?: BattleState['activeStack']
}
