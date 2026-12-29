import type { HeroMagicState } from './battle-scene-actions.mjs'
import type { BattleState } from './battle-state.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { MobileEngineState } from './mobile-engine-events.types.mjs'
import type { PendingSpellCancellation } from './spell-targeting.mjs'

export type MobileCombatState = MobileEngineState &
  BattleState &
  Pick<HeroMagicState, 'canWait'>

export interface MobileCombatOrdersOptions {
  readonly current: () => MobileCombatState
  readonly command: SendOrder
  readonly clearSelection: () => void
  readonly clearBattleMove: () => void
  readonly sheetOpen: () => boolean
  readonly closeSheet: () => void
  readonly refresh: () => void
  readonly notify: (message: string) => void
}

export interface MobileCombatOrders {
  readonly effectiveBattle: () => MobileCombatState
  readonly pendingAuto: () => boolean | null
  readonly requestAutocombat: (enabled: boolean) => boolean
  readonly pendingSpell: () => PendingSpellCancellation | null
  readonly cancelSpell: (action?: number | null, value?: number) => boolean
  readonly takeStance: (action: number) => void
  readonly update: () => void
}
