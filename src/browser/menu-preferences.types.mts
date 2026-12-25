import type {
  battleOneClick,
  spellOneClick,
  BattleView,
} from './battle-preferences.mjs'

export interface MenuPreferences {
  readonly mapOneClick: boolean
  readonly battleOneClick: boolean
  readonly spellOneClick: boolean
  readonly lossEstimates: boolean
  readonly battleView: BattleView
}
