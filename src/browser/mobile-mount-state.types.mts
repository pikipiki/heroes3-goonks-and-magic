import type { BattlePoint } from './battle-state.mjs'
import type { MobileEngineState } from './mobile-engine-events.types.mjs'

export interface MobileMountState {
  engine: MobileEngineState
  zoom: number
  focus: BattlePoint | null
  selectedPoint: BattlePoint | null
  battleMove: boolean
  battleCamera: BattlePoint | null
  battleSession: boolean
  townWhole: boolean
  townPortraitEnabled: boolean
  detailReturn: 'army' | ''
}
