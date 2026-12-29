import type { BattleCapabilities } from './battle-phase.mjs'
import type { BattlePoint, BattleState } from './battle-state.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { MobilePointer } from './mobile-pointer.types.mjs'

export type SelectMobileBattlePoint = (point: BattlePoint) => void

export interface MobileBattleSelectionOptions {
  readonly current: () => BattleState
  readonly capabilities: () => BattleCapabilities
  readonly getPrevious: () => BattlePoint | null
  readonly setSelection: (point: BattlePoint | null) => void
  readonly setMoving: (moving: boolean) => void
  readonly spellPending: () => boolean
  readonly vertical: () => boolean
  readonly confirm: (point: BattlePoint) => void
  readonly pointer: MobilePointer['send']
  readonly command: SendOrder
  readonly notify: (message: string) => void
  readonly renderPanel: () => void
  readonly renderControls: () => void
  readonly clock?: () => number
}
